import {
  $,
  Resource,
  component$,
  type QwikSubmitEvent,
  useResource$,
  useSignal,
} from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";

type Todo = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

type TodoStats = {
  total: number;
  completed: number;
  active: number;
};

type DashboardPayload = {
  todos: Todo[];
  todoStats: TodoStats;
};

type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

const GRAPHQL_ENDPOINT =
  import.meta.env.PUBLIC_GRAPHQL_ENDPOINT ?? "http://localhost:3000/graphql";

const DASHBOARD_QUERY = /* GraphQL */ `
  query Dashboard {
    todos {
      id
      title
      completed
      updatedAt
    }
    todoStats {
      total
      completed
      active
    }
  }
`;

const CREATE_TODO_MUTATION = /* GraphQL */ `
  mutation CreateTodo($input: CreateTodoInput!) {
    createTodo(input: $input) {
      id
      title
      completed
      updatedAt
    }
  }
`;

const TOGGLE_TODO_MUTATION = /* GraphQL */ `
  mutation ToggleTodo($id: ID!) {
    toggleTodo(id: $id) {
      id
      completed
      updatedAt
    }
  }
`;

const REMOVE_TODO_MUTATION = /* GraphQL */ `
  mutation RemoveTodo($id: ID!) {
    removeTodo(id: $id) {
      id
    }
  }
`;

const requestGraphQL = async <T,>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> => {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`GraphQL request failed (${response.status})`);
  }

  const payload = (await response.json()) as GraphQLResponse<T>;

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("\n"));
  }

  if (!payload.data) {
    throw new Error("GraphQL response did not include a data payload");
  }

  return payload.data;
};

export default component$(() => {
  const refreshSignal = useSignal(0);
  const newTitle = useSignal("");
  const isMutating = useSignal(false);
  const feedback = useSignal<string | null>(null);

  const todosResource = useResource$<DashboardPayload>(async ({ track }) => {
    track(() => refreshSignal.value);
    return requestGraphQL<DashboardPayload>(DASHBOARD_QUERY);
  });

  const runMutation = $(
    async (query: string, variables?: Record<string, unknown>) => {
      isMutating.value = true;
      feedback.value = null;
      try {
        await requestGraphQL(query, variables);
        refreshSignal.value++;
      } catch (error) {
        feedback.value =
          error instanceof Error
            ? error.message
            : "Something went wrong. Please retry.";
      } finally {
        isMutating.value = false;
      }
    },
  );

  const handleCreate = $(
    async (event: QwikSubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      const title = newTitle.value.trim();
      if (!title) {
        feedback.value = "Please provide a todo title.";
        return;
      }

      await runMutation(CREATE_TODO_MUTATION, {
        input: { title },
      });
      newTitle.value = "";
    },
  );

  const handleToggle = $((id: string) => runMutation(TOGGLE_TODO_MUTATION, { id }));
  const handleRemove = $((id: string) => runMutation(REMOVE_TODO_MUTATION, { id }));

  return (
    <section class="dashboard">
      <article class="panel hero">
        <span class="eyebrow">Neon + Nest GraphQL</span>
        <h1>Todo control center.</h1>
        <p>
          Qwik renders the UI, NestJS exposes a GraphQL API, and Neon Postgres
          persists your tasks with zero friction.
        </p>
        <span class="endpoint">{GRAPHQL_ENDPOINT}</span>
      </article>

      <article class="panel form-panel">
        <form preventdefault:submit onSubmit$={handleCreate} class="todo-form">
          <input
            class="todo-input"
            type="text"
            name="title"
            placeholder="Add a todo, e.g. Ship the Qwik + Nest stack"
            value={newTitle.value}
            onInput$={(event) =>
              (newTitle.value = (event.target as HTMLInputElement).value)
            }
            aria-label="Todo title"
          />
          <button class="primary-btn" type="submit" disabled={isMutating.value}>
            {isMutating.value ? "Saving…" : "Add todo"}
          </button>
        </form>
        <div class="status-row">
          <span class="status-chip">
            <span>GraphQL</span>
            <span aria-hidden="true">•</span>
            <span>{isMutating.value ? "Syncing" : "Live"}</span>
          </span>
          <span class="muted">
            All changes go through the Nest GraphQL API backed by Neon.
          </span>
        </div>
        {feedback.value && <p class="error-banner">{feedback.value}</p>}
      </article>

      <article class="panel todos-panel">
        <Resource
          value={todosResource}
          onPending={() => (
            <div class="skeleton-list">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} class="skeleton-line" />
              ))}
            </div>
          )}
          onRejected={(error) => (
            <p class="error-banner">{error.message}</p>
          )}
          onResolved={(data) => (
            <>
              <div class="stats-grid">
                <div class="stat-card">
                  <p class="stat-label">Total</p>
                  <p class="stat-value">{data.todoStats.total}</p>
                </div>
                <div class="stat-card">
                  <p class="stat-label">Active</p>
                  <p class="stat-value">{data.todoStats.active}</p>
                </div>
                <div class="stat-card">
                  <p class="stat-label">Completed</p>
                  <p class="stat-value success">
                    {data.todoStats.completed}
                  </p>
                </div>
              </div>

              {data.todos.length === 0 ? (
                <div class="empty-state">
                  Add your first todo to start syncing with Neon DB.
                </div>
              ) : (
                <ul class="todo-list">
                  {data.todos.map((todo) => (
                    <li
                      key={todo.id}
                      class={{
                        "todo-item": true,
                        completed: todo.completed,
                      }}
                    >
                      <span class="todo-title">{todo.title}</span>
                      <div class="todo-actions">
                        <button
                          type="button"
                          class="icon-btn"
                          onClick$={() => handleToggle(todo.id)}
                          aria-label={
                            todo.completed ? "Mark as active" : "Mark as done"
                          }
                        >
                          {todo.completed ? "↺" : "✓"}
                        </button>
                        <button
                          type="button"
                          class="icon-btn delete"
                          aria-label="Delete todo"
                          onClick$={() => handleRemove(todo.id)}
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        />
      </article>
    </section>
  );
});

export const head: DocumentHead = {
  title: "Neon Todo Dashboard",
  meta: [
    {
      name: "description",
      content:
        "Full-stack todo app powered by Qwik, Nest GraphQL, and Neon Postgres.",
    },
  ],
};
