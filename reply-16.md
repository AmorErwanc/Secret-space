# Reply 16 · 统一后端调用架构 · 四功能共用一套逻辑

> 补充 reply-15 · 方案讨论稿

---

## 核心思路

四个功能（Ta 的此刻 / 共度片刻 / 小游戏 / Ta 的世界）的后端调用流程**高度同构**：

```
输入 → 拼 prompt → 调 LLM → 解析输出 → 后处理 → 推送前端
```

差异只在：**prompt 模板**和**输出 schema**。

所以后端只需要**一个通用生成服务**，通过配置切换行为。

---

## 统一架构：ContentGenerationService

### 接口定义

```
POST /api/content/generate

Body:
{
  "task_type": "ta_moment" | "date_scene" | "game_round" | "game_settlement" | "ta_world_browser" | "ta_world_shopping",
  "user_id": "xxx",
  "character_id": "xxx",
  "input_params": { ... },        // 各功能特有参数（约会的 place/weather 等）
  "session_context": {            // 可选，需要上下文的功能传入
    "previous_summary": "...",    // 上次摘要（Ta 的此刻用）
    "conversation_summary": "..." // 对话摘要（自由交互用）
  }
}

Response:
{
  "task_type": "ta_moment",
  "content": { ... },             // 解析后的结构化数据（各功能不同）
  "trigger": {                    // 统一回聊 Trigger（每次都附带生成）
    "discovered_fact": "...",
    "user_intent": "...",
    "visible_seed": "..."
  },
  "image_desc": "..." | null      // 需要生图时才有
}
```

### 内部处理流程（对所有 task_type 通用）

```python
class ContentGenerationService:
    
    def generate(self, task_type, user_id, character_id, input_params, session_context):
        
        # 1. 拉取通用上下文（所有功能共用）
        character_profile = self.get_character_profile(character_id)
        memory_context = self.get_or_refresh_memory(user_id, character_id)
        
        # 2. 从配置中心获取该 task_type 的 prompt 模板 + output schema
        config = TASK_CONFIGS[task_type]
        
        # 3. 渲染 prompt（模板 + 变量填充）
        system_prompt = config.system_template.format(
            character_name=character_profile.name,
            character_profile=character_profile.description,
            memory_context=memory_context.to_yaml(),
            **input_params,
            **(session_context or {}),
        )
        user_prompt = config.user_template.format(**input_params)
        
        # 4. 调用 LLM（统一调用层，所有功能共用）
        raw_output = self.llm_client.chat(
            model=config.model,           # 各功能可配不同模型
            system=system_prompt,
            user=user_prompt,
            temperature=config.temperature,
        )
        
        # 5. 解析输出（统一 YAML 解析 + 兜底）
        parsed = self.parse_yaml_output(raw_output, config.output_schema)
        
        # 6. 后处理（生图、存储等，通用流程）
        if parsed.get('image_desc'):
            self.queue_image_generation(parsed['image_desc'], character_id)
        
        self.save_to_db(task_type, user_id, parsed)
        self.push_to_frontend(user_id, task_type, parsed)
        
        return parsed
```

### 配置中心（只变更 prompt，不变更代码）

```python
TASK_CONFIGS = {
    "ta_moment": TaskConfig(
        model="deepseek-chat",
        temperature=0.85,
        system_template="你是「{character_name}」的内心世界模拟器...",
        user_template="当前时段：{time_period}，上次摘要：{previous_summary}",
        output_schema=MomentCallResponseSchema,
        include_trigger=True,
        include_image=True,         # 是否可能需要生图
    ),
    "date_scene": TaskConfig(
        model="deepseek-chat",
        temperature=0.9,
        system_template="你是一个乙游剧情编剧，为「{character_name}」和用户写一段约会剧情...",
        user_template="地点：{place}，天气：{weather}，氛围：{atmosphere}，场景：{scene}",
        output_schema=DateSceneSchema,
        include_trigger=True,
        include_image=True,
    ),
    "game_round": TaskConfig(
        model="deepseek-chat",
        temperature=0.8,
        system_template="你是一个真心话大冒险的题目设计师...",
        user_template="为「{character_name}」和用户设计 5 轮真心话大冒险",
        output_schema=GameRoundSchema,
        include_trigger=False,      # 题库不需要 trigger，结算时才需要
    ),
    "game_settlement": TaskConfig(
        model="deepseek-chat",
        temperature=0.8,
        system_template="你是一个羁绊票根生成器...",
        user_template="本局对话回顾：{dialogue_summary}",
        output_schema=GameSettlementSchema,
        include_trigger=True,
    ),
    "ta_world_browser": TaskConfig(
        model="deepseek-chat",
        temperature=0.85,
        system_template="你负责生成「{character_name}」的浏览器搜索记录...",
        user_template="",           # 无额外输入
        output_schema=TaWorldBrowserSchema,  # 待你定页面后填充
        include_trigger=True,
    ),
    "ta_world_shopping": TaskConfig(
        model="deepseek-chat",
        temperature=0.85,
        system_template="你负责生成「{character_name}」的购物清单...",
        user_template="",
        output_schema=TaWorldShoppingSchema,
        include_trigger=True,
    ),
}
```

### 关键复用点

| 层 | 复用度 | 说明 |
|---|---|---|
| LLM 调用 | **100%** | 统一 `llm_client.chat()`，只传不同的 system/user prompt |
| YAML 解析 + 兜底 | **100%** | 统一 `parse_yaml_output()`，按 schema 校验，失败走 json-repair |
| 记忆摘要提取 | **100%** | 统一 `get_or_refresh_memory()`，缓存 3h + 15 轮阈值 |
| 角色人设获取 | **100%** | 统一 `get_character_profile()` |
| Trigger 生成 | **100%** | prompt 末尾统一追加 trigger 输出指令（`include_trigger=True` 时） |
| 生图流程 | **100%** | 统一 `queue_image_generation()`（image_desc → 转写 → 生图） |
| 存储 + 推送 | **100%** | 统一存表 + WebSocket 推送 |
| **唯一变量** | | **system_template + user_template + output_schema** |

### Trigger 统一追加指令

当 `include_trigger=True` 时，在 system_prompt 末尾自动追加：

```
同时请在输出末尾附带一个 trigger 字段，包含：
- discovered_fact：用 1-2 句话描述用户刚刚看到了什么内容
- user_intent：用户可能想追问角色什么
- visible_seed：用户在主聊天中会看到的一句引子话（口语化，像用户自己说的）
```

这段指令对所有功能通用，不需要每个 prompt 单独写。

---

## 自由交互的特殊处理

共度片刻的 10 轮自由交互和上面的"单次生成"不同，它是**多轮对话**。但仍然复用同一个服务：

```python
# task_type = "date_free_chat"（特殊类型）
TASK_CONFIGS["date_free_chat"] = TaskConfig(
    model="doubao-seed-1.6-flash",   # 用便宜模型
    temperature=0.9,
    system_template="你是「{character_name}」，正在和用户约会中。场景：{scene_context}...",
    user_template="{user_message}",   # 用户本轮发言
    output_schema=None,               # 纯文本输出，不需要结构化
    include_trigger=False,            # 过程中不生成 trigger
)
```

唯一差异：`output_schema=None` → 跳过 YAML 解析，直接返回文本。

---

## 开发成本估算

| 组件 | 工作量 | 说明 |
|---|---|---|
| ContentGenerationService 核心 | 1 次 | 通用框架，后续不改 |
| MemoryContextService | 1 次 | 摘要提取 + 缓存，后续不改 |
| ImageGenerationQueue | 1 次 | 生图流水线，后续不改 |
| ChatTriggerService | 1 次 | inject-trigger 接口，后续不改 |
| **每新增一个功能** | **只写 prompt + schema** | 0 代码，纯配置 |

---

## 追问（合并 reply-15 的）

**Q1**：Trigger 生成选方案 A（LLM 附带生成，推荐）还是方案 B（模板化）？

**Q2**：`visible_seed` 固定一条还是让用户选？

**Q3**：inject-trigger 后自动跳转主线聊天还是 toast 提示？

**Q4**：这个统一架构你觉得可行吗？还是有你们后端已有的框架约束需要我调整？
