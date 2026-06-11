## 1. 架构设计

```mermaid
graph TB
    subgraph "Frontend (React 18 + Vite)"
        A["创作工作台页面"]
        B["历史记录页面"]
        C["标签管理组件"]
        D["导出中心组件"]
        E["Zustand全局状态"]
        F["Tailwind样式系统"]
    end
    subgraph "Backend (Express 4 + TS, Port 8675)"
        G["API路由层"]
        H["NLP核心服务"]
        I["风格迁移引擎"]
        J["规则引擎层"]
        K["限流中间件"]
        L["敏感词过滤器"]
        M["相似度检测模块"]
        N["文本缓存层"]
        O["历史记录管理"]
        P["标签分类管理"]
    end
    subgraph "数据层 (本地存储)"
        Q["SQLite (历史/标签)"]
        R["LRU内存缓存"]
        S["JSON文件持久化"]
    end
    A --> E
    B --> E
    C --> E
    D --> E
    E --> G
    G --> K
    K --> L
    L --> H
    H --> I
    I --> J
    J --> M
    M --> N
    N --> O
    O --> P
    N --> R
    O --> Q
    P --> Q
    O --> S
```

## 2. 技术栈说明

- **前端框架**：React 18 + TypeScript 5
- **构建工具**：Vite 5
- **样式方案**：TailwindCSS 3 + CSS Variables
- **状态管理**：Zustand 4（轻量、极简API）
- **路由方案**：React Router DOM 6
- **图标库**：Lucide React
- **后端框架**：Express 4 + TypeScript (ESM)
- **运行端口**：8675
- **数据库**：better-sqlite3（轻量嵌入型）
- **API风格**：RESTful + JSON
- **限流方案**：express-rate-limit + 滑动窗口
- **敏感词库**：DFA算法多级过滤

## 3. 路由定义

### 前端路由
| 路由 | 页面组件 | 用途 |
|------|----------|------|
| `/` | Workbench | 智能创作工作台（首页） |
| `/history` | History | 历史记录管理 |
| `/tags` | Tags | 标签分类管理 |
| `/export` | Export | 批量导出中心 |

### 后端API路由（端口8675）
| 方法 | 路径 | 用途 |
|------|------|------|
| POST | `/api/v1/polish` | 语句润色 |
| POST | `/api/v1/rewrite` | 句式改写 |
| POST | `/api/v1/restructure` | 语义保留重组 |
| POST | `/api/v1/style-transfer` | 风格迁移（指定风格） |
| POST | `/api/v1/expand` | 篇幅扩写 |
| POST | `/api/v1/shrink` | 篇幅缩写 |
| POST | `/api/v1/keywords-implant` | 关键词植入 |
| POST | `/api/v1/similarity` | 相似度检测 |
| POST | `/api/v1/filter-check` | 敏感词预检 |
| GET | `/api/v1/history` | 获取历史列表（分页/筛选） |
| POST | `/api/v1/history` | 保存历史记录 |
| PUT | `/api/v1/history/:id` | 更新历史（标签/分类） |
| DELETE | `/api/v1/history/:id` | 删除单条 |
| POST | `/api/v1/history/batch-delete` | 批量删除 |
| POST | `/api/v1/history/export` | 批量导出 |
| GET | `/api/v1/tags` | 获取所有标签分类 |
| POST | `/api/v1/tags` | 创建标签/分类 |
| PUT | `/api/v1/tags/:id` | 更新标签/分类 |
| DELETE | `/api/v1/tags/:id` | 删除标签/分类 |
| GET | `/api/v1/health` | 健康检查 |

## 4. API数据结构定义

```typescript
// 通用请求封装
interface ApiRequest<T> {
  data: T;
  requestId: string;
  timestamp: number;
}

// 通用响应
interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: number;
  requestId: string;
}

// 文本处理类型
type ProcessMode = 'polish' | 'rewrite' | 'restructure';
type StyleType = 'formal' | 'lively' | 'ancient' | 'minimal';
type InputMode = 'longtext' | 'paragraph' | 'shorttext';

// 处理请求
interface ProcessRequest {
  mode: ProcessMode;
  inputMode: InputMode;
  texts: string[];
  style?: StyleType;
  keywords?: string[];
  expandRatio?: number; // 1.5-3.0
  shrinkRatio?: number; // 0.3-0.7
}

// 处理响应
interface ProcessResult {
  id: string;
  original: string;
  processed: string;
  similarity: number; // 0-100
  duplicateSpans: Array<{ start: number; end: number; level: 'low' | 'medium' | 'high' }>;
  sensitiveWords: string[];
  style: StyleType;
  wordCount: { original: number; processed: number };
}

interface ProcessResponse {
  results: ProcessResult[];
  totalSimilarity: number;
  warnings: string[];
}

// 历史记录
interface HistoryItem {
  id: string;
  createdAt: number;
  updatedAt: number;
  mode: ProcessMode;
  inputMode: InputMode;
  style: StyleType;
  results: ProcessResult[];
  tags: string[];
  category?: string;
  title: string;
}

// 标签/分类
interface Tag {
  id: string;
  name: string;
  color: string;
  type: 'tag' | 'category';
  parentId?: string;
  count?: number;
}
```

## 5. 后端服务分层图

```mermaid
graph LR
    A["HTTP请求"] --> B["限流中间件"]
    B --> C["日志中间件"]
    C --> D["参数校验层 (Zod)"]
    D --> E["Controller控制器"]
    E --> F["Service业务层"]
    F --> G["NLP处理引擎"]
    F --> H["风格迁移服务"]
    F --> I["规则引擎服务"]
    F --> J["相似度算法"]
    F --> K["敏感词DFA过滤"]
    F --> L["缓存服务 (LRU)"]
    F --> M["Repository仓储层"]
    M --> N["SQLite持久化"]
    M --> O["JSON文件存储"]
    L --> P["内存Map"]
```

## 6. 数据模型

### 6.1 ER关系图

```mermaid
erDiagram
    HISTORY ||--o{ HISTORY_TAG : has
    TAG ||--o{ HISTORY_TAG : belongs
    CATEGORY ||--o{ HISTORY : contains
    TAG {
        string id PK
        string name
        string color
        string type
        string parent_id FK
        datetime created_at
    }
    CATEGORY {
        string id PK
        string name
        string color
        string parent_id FK
    }
    HISTORY {
        string id PK
        string title
        string mode
        string input_mode
        string style
        json results
        string category_id FK
        datetime created_at
        datetime updated_at
    }
    HISTORY_TAG {
        string history_id FK
        string tag_id FK
    }
```

### 6.2 SQLite建表语句

```sql
-- 历史记录表
CREATE TABLE IF NOT EXISTS histories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    mode TEXT NOT NULL,
    input_mode TEXT NOT NULL,
    style TEXT NOT NULL,
    results TEXT NOT NULL, -- JSON serialized
    category_id TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE INDEX idx_histories_created ON histories(created_at DESC);
CREATE INDEX idx_histories_category ON histories(category_id);
CREATE INDEX idx_histories_mode ON histories(mode);

-- 标签表
CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    color TEXT DEFAULT '#3B82F6',
    type TEXT NOT NULL DEFAULT 'tag', -- 'tag' | 'category'
    parent_id TEXT,
    created_at INTEGER NOT NULL
);

-- 历史-标签关联表
CREATE TABLE IF NOT EXISTS history_tags (
    history_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    PRIMARY KEY (history_id, tag_id),
    FOREIGN KEY (history_id) REFERENCES histories(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE INDEX idx_ht_history ON history_tags(history_id);
CREATE INDEX idx_ht_tag ON history_tags(tag_id);

-- 缓存表
CREATE TABLE IF NOT EXISTS text_cache (
    id TEXT PRIMARY KEY, -- hash(original+mode+style)
    original TEXT NOT NULL,
    mode TEXT NOT NULL,
    style TEXT NOT NULL,
    processed TEXT NOT NULL,
    similarity REAL NOT NULL,
    hit_count INTEGER DEFAULT 1,
    created_at INTEGER NOT NULL,
    last_hit_at INTEGER NOT NULL
);

CREATE INDEX idx_cache_key ON text_cache(original, mode, style);
```
