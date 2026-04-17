# 🚀 MCP Project Planner (Cloudflare Workers)

An AI-integrated backend built using **Model Context Protocol (MCP)** that allows AI agents (like Cursor/Claude) to manage projects and todos through natural language.

---

## 🌐 Live Demo

🔗 https://project-planner-mcp.mashapoguajay.workers.dev

---

## 📌 Overview

This project demonstrates how to build an **AI-native backend** where LLM agents can directly invoke application logic using MCP tools.

Users can:

* Create projects
* List all projects
* Add todos to a project
* Update and delete todos
* Delete projects

All operations are handled via **MCP tools**, not traditional REST APIs.

---

## 🛠️ Tech Stack

* **TypeScript**
* **Cloudflare Workers (Serverless Edge Runtime)**
* **Cloudflare KV (Key-Value Storage)**
* **Model Context Protocol (MCP)**
* **Zod (Schema Validation)**

---

## ⚙️ Architecture

```text
User Prompt (Cursor/Claude)
        ↓
   MCP Client (Agent Mode)
        ↓
   MCP Server (/mcp endpoint)
        ↓
 Cloudflare Worker (Tools Execution)
        ↓
 Cloudflare KV (Storage)
        ↓
   Response → AI Agent
```

---

## 🔧 MCP Tools Implemented

### 📁 Project Management

* `create_project` → Create a new project
* `list_projects` → Get all projects
* `get_project` → Fetch single project
* `delete_project` → Delete a project

### ✅ Todo Management

* `create_todo` → Add a todo to a project
* `get_todo` → Get single todo
* `get_all_todos` → Fetch all todos
* `update_todo` → Update todo status/content
* `delete_todo` → Remove a todo

---

## 🗄️ Data Storage Design (KV Keys)

```text
project:list                  → [projectId1, projectId2]
project:{projectId}           → project object
project:{projectId}:todos     → [todoId1, todoId2]
todo:{todoId}                 → todo object
```

---

## 🔄 Data Handling

* **Serialization:** `JSON.stringify()` used before storing data in KV
* **Deserialization:** `JSON.parse()` used after retrieving data
* Ensures structured data persistence in a string-based storage system

---

## 🚀 Getting Started (Local Development)

### 1️⃣ Install dependencies

```bash
npm install
```

### 2️⃣ Run locally

```bash
npx wrangler dev
```

### 3️⃣ Open

```
http://127.0.0.1:8787
```

---

## 🌍 Deployment

```bash
npx wrangler deploy
```

After deployment, your server will be available globally via Cloudflare Workers.

---

## 🔗 MCP Configuration (Cursor)

Add this to your MCP config:

```json
{
  "mcpServers": {
    "planner": {
      "url": "https://project-planner-mcp.mashapoguajay.workers.dev/mcp"
    }
  }
}
```

---

## 🧠 Key Learnings

* Built an **AI-integrated backend** using MCP
* Understood **serverless edge architecture**
* Designed scalable KV-based storage patterns
* Implemented async workflows using `async/await`
* Integrated backend tools with AI agents

---

## ⚠️ Notes

* This is not a traditional REST API backend
* MCP servers are designed to be consumed by AI agents, not browsers
* Root route (`/`) is only used for health check

---

## 📌 Future Improvements

* Add authentication (JWT / API keys)
* Add user-specific project isolation
* Improve error handling and validation
* Add UI dashboard for visualization

---

## 👨‍💻 Author

**Ajay Kumar**
📧 [mashapoguajay@gmail.com](mailto:mashapoguajay@gmail.com)
🔗 https://github.com/your-username

---
