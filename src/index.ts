import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpAgent } from "agents/mcp";
import { z } from "zod";
// defining types in our server 
interface Project {
	id:string,
	name:string,
	description:string,
	createdAt:string;
	updatedAt:string;
}
// defining types in our server 
// each Todo -> 1 Project 
interface Todo {
	id:string,
	projectId:string,
	title:string,
	description?:string // optional
	status : "pending" | "in_progress" | "completed"; //   union type "pending" | "in-progress" | "completed";
	priority : "low" | "medium" | "high";
	createdAt:string;
	updatedAt:string;
}

// Define our MCP agent with tools
export class MyMCP extends McpAgent {
	server = new McpServer({
		name: "Project Planner MCP",
		version: "1.0.0",
	});

	private get kv(): KVNamespace{
		return (this.env as Env).PROJECT_PLANNER_STORE;
	}
    /*
	project:list is a key in Cloudfare KV  "project:list" → value 
	📦 Visual clarity
   KV storage looks like this:
   {
   "project:list": '["p1","p2"]',
   "project:123:todos": '["t1","t2"]'
   }
	*/
	private async getProjectList(): Promise<string[]> {
		const listDate = await this.kv.get(
			"project:list"  
		);
		return listDate ? JSON.parse(listDate) : [];
	}

	private async getTodoList(projectId:string): Promise<string[]> {
		const listData = await this.kv.get(
			`project:${projectId}:todos`
		);
		return listData ? JSON.parse(listData) : [];
	}

	private async getTodosByProject(projectId:string): Promise<Todo[]>{
		const todoList = await this.getTodoList(projectId)
		const todos:Todo[] = []
		for(const todoId of todoList){
			const todoData = await this.kv.get(`todo:${todoId}`)
			if(todoData) {
				todos.push(JSON.parse(todoData))
			}
		}
		return todos;
	}

   


	async init() {
		// 1 Tool for Creating a new project
	   this.server.registerTool(
		"create_project", // name 
		{ // config object 
			description : "Created a new project",
			inputSchema:{
              name:z.string().describe("Project name"),
			  description:z.string().describe("Project description")
			},
		}, // handler 
		async({name,description}) => {
			const projectId = crypto.randomUUID(); // create an ID for each project 
			const project : Project = {
				id: projectId,
				name,
				description,
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString()
			};
            // save data into kv wait until it completes -> then continue 
			await this.kv.put(`project:${projectId}`,JSON.stringify(project));// created a new project
			  /*
			  Call KV API
                ↓
             Pause THIS function
                ↓
             Event loop continues other work
                ↓
             KV finishes storing data
                ↓
              Function resumes
			  */
		 // added project to projectList 
		   const projectList = await this.getProjectList();
		   projectList.push(projectId);
		   // add the updatedList -> KV 
		   await this.kv.put("project:list", JSON.stringify(projectList));
           return {
			content: [
				{
                  type:"text",
				  text: JSON.stringify(project,null,2)
				}
			]
		  }  
		}
	   );
	   // 2 Tool for List of projects 
	   this.server.registerTool("list_projects",
		   {
			description : "List all projects",
			// no input schema needed 
		  },
	    async() => {
		const projectList = await this.getProjectList()
		const projects: Project[] = []
		for(const projectId of projectList){
			const projectData = await this.kv.get(`project:${projectId}`);
			if(projectData){
				projects.push(JSON.parse(projectData))
			}
		}
		return {
			content: [
			  {
				type: "text",
				text: JSON.stringify(projects, null, 2)
			  }
			]
		  };
	   } // async func/handler ends here 
	);// method ends here 
	// 3. Tool for getting a specific project by its ID 
	this.server.registerTool("get_project",
	    {
		description : "Get specific project by ID ", 
			inputSchema : {
             project_id:z.string().describe("Poject Id")
			},
		},
		async({project_id}) => {	// handler
			const projectData = await this.kv.get(`project:${project_id}`)
			if(!projectData) {
				throw new Error(`Project with this ID:${project_id} not found`);
			}
			const project:Project = JSON.parse(projectData);
			const todos = await this.getTodosByProject(project_id);
			return {
				content : [
					{
						type : "text",
						text:JSON.stringify({project,todos},null,2),
					},
				],
			};
	}
)
     // 4. Tool for Creating todo in a specific  Project 
	this.server.registerTool("create_todo",{
		description:"Create a new todo",
		inputSchema : {
            project_id:z.string().describe("Project ID"),
			title:z.string().describe("Todo title"),
			description:z.string().optional().describe("Todo description"),
			priority:z.enum(["low", "medium", "high"]).optional().describe("Todo priority")
		}, 
	},
	async({project_id,title,description,priority}) => {
			const projectData = await this.kv.get(`project:${project_id}`);
			if(!projectData){
				throw new Error(`Project with this  id : ${project_id} not found`);
			}
			const todoId = crypto.randomUUID()
			const todo:Todo = {
				id:todoId,
				projectId:project_id,
				title,
				description: description || "",
				status : "pending",
				priority : priority || "medium" ,
				createdAt : new Date().toISOString(),
				updatedAt : new Date().toISOString()
			};
			await this.kv.put(`todo:${todoId}`,JSON.stringify(todo));
			// add todos to todoList 
			const todoList = await this.getTodoList(project_id);
			todoList.push(todoId);
			// add the updated list(todoList) to KV
			await this.kv.put(
				`project:${project_id}:tools`,
				JSON.stringify(todoList)
			);
			return {
			 content: [
				 {
				   type:"text",
				   text: JSON.stringify(todo,null,2)
				 }
			 ]
		   }
	}
)
// 5 . Update Todo 
this.server.registerTool("update_todo", 
	{
        description : "Update a todo's properties", 
		inputSchema : {
			todo_id:z.string().describe("Todo ID"),
			title:z.string().optional().describe("New todo title"),
			description : z.string().optional().describe("New todo description"),
			status : z
			.enum(["pending","in_progress", "completed"])
			.optional()
			.describe("New todo status"),
			priority:z
			.enum(["low","medium","high"])
			.optional()
			.describe("New todo priority")
		}
    }, async ({todo_id,title,description,status,priority}) => {
		 // 1) Get todo data 
		 // 2) if it doesnt exist throw error or else update it's fields if it exist 
		 const todoData = await this.kv.get(`todo:${todo_id}`)
		 if(!todoData){
			throw new Error(`Todo with ID: ${todo_id} not found`)
		 }
		 const todo:Todo = JSON.parse(todoData)
        // update the fields 
		if(title) todo.title = title;
		if(description) todo.description = description;
		if(status) todo.status = status;
		if(priority) todo.priority = priority;
		todo.updatedAt = new Date().toISOString();
		// update the todo files and add them Key-value of cloudflare
		await this.kv.put(`todo:${todo_id}`,JSON.stringify(todo))

		return {
			content : [
				{
					type:"text",
					text: JSON.stringify(todo,null,2)
				}
			]
		}
	}
)
// 6. Delete project & todos
this.server.registerTool("delete_project", 
	{
        description : "Delete a project and its todos", 
		inputSchema : {
			project_id : z.string().describe("Project Id")
		}
    }, async ({project_id}) => {
		const projectData = await this.kv.get(`project:${project_id}`);
		if(!projectData){
			throw new Error(`Project with this ID:${project_id} not found`);
		}
		//const project: Project = JSON.parse(projectData);
		// Delete all todos of the project  
		const todos = await this.getTodosByProject(project_id);
		// get todos and delete each todo  item
		for(const todo of todos){
			await this.kv.delete(`todos:${todo.id}`)
		}
		// Delete project todo list
		await this.kv.delete(`project:${project_id}:todos`)
		// Delete a project
		await this.kv.delete(`project:${project_id}`)

		// Remove project from the project list 
		// get projectlist and filter it to remove the project 
		const projectList = await this.getProjectList()
		const updatedList = projectList.filter(id => id !== project_id)
		// add all items to updated list expect the id the fails our condition 
		await this.kv.put("projecct:list", JSON.stringify(updatedList))

		return {
			content : [
				{
					type:"text",
					text:`Project ${project_id} and all its todos have been deleted `
				}
			]
		}
	}
)
//7. delete specific todo 
this.server.registerTool("delete_todo",
	{
		description : "Delete todo from a project",
		inputSchema:{
			todo_id : z.string().describe("Todo ID")
		}
     }, async ({todo_id}) => {
		const todoData = await this.kv.get(`todo:${todo_id}`);
		if(!todoData){
			throw new Error(`Todo with ID: ${todo_id} not found!`);
		}
		const todo : Todo = JSON.parse(todoData);
		// update the todoList
		// Remove from projects todo list 
		const todoList = await this.getTodoList(todo.projectId);
		// create a new arr[] with updated items 
		const updatedList = todoList.filter(id => id !== todo_id)
		await this.kv.put(
			`project:${todo.projectId}:todos`, 
			JSON.stringify(updatedList)
		);
		// Remove todo 
        await this.kv.delete(`todo:${todo_id}`)
		return {
			content : [
				{
					type : "text",
					text: `Todo ${todo_id} has been deleted`
				}
			]
		}
	 })
	 // 8. Get specific Todo 
	this.server.registerTool("get_todo",
		{
			description : "Get a specific todo by ID",
			inputSchema : {
				todo_id:z.string().describe("Todo ID")
			}
	    }, async({todo_id}) => {
			const todoData = await this.kv.get(`todo:${todo_id}`);
			if(!todoData){
				throw new Error(`Todo with ID: ${todo_id} not found!`);
			}
			const todo : Todo = JSON.parse(todoData);
			return {
				content : [
					{
						type : "text",
						text : JSON.stringify(todo,null,2)
					}
				]
			}
		})
   //9. List all todos in a project 

}
}// main async init() func ends here 

export default {
	fetch(request: Request, env: Env, ctx: ExecutionContext) {
		const url = new URL(request.url);

		if (url.pathname === "/") {
			return new Response("MCP Server is running 🚀");
			// return MyMCP.serve("/mcp").fetch(request, env, ctx);
		}
		if (url.pathname.startsWith("/mcp")) {
			return MyMCP.serve("/mcp").fetch(request, env, ctx);
		  }
		
       return new Response("Not found", { status: 404 });
	},
};
