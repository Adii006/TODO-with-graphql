import {
  $,
  Resource,
  component$,
  type QwikSubmitEvent,
  useResource$,
  useSignal,
  useVisibleTask$,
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

type UserProfile = {
  id: string;
  email: string;
};

type AuthResponse = {
  accessToken: string;
  user: UserProfile;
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

const LOGIN_MUTATION = /* GraphQL */ `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      user {
        id
        email
      }
    }
  }
`;

const REGISTER_MUTATION = /* GraphQL */ `
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      accessToken
      user {
        id
        email
      }
    }
  }
`;

const ME_QUERY = /* GraphQL */ `
  query Me {
    me {
      id
      email
    }
  }
`;

const requestGraphQL = async <T,>(
  query: string,
  variables?: Record<string, unknown>,
  token?: string | null,
): Promise<T> => {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
  const authFeedback = useSignal<string | null>(null);
  const authMode = useSignal<"login" | "register">("login");
  const authEmail = useSignal("");
  const authPassword = useSignal("");
  const authToken = useSignal<string | null>(null);
  const currentUser = useSignal<UserProfile | null>(null);
  const authLoading = useSignal(false);

  const todosResource = useResource$<DashboardPayload>(async ({ track }) => {
    track(() => refreshSignal.value);
    const token = track(() => authToken.value);

    if (!token) {
      return {
        todos: [],
        todoStats: { total: 0, active: 0, completed: 0 },
      };
    }

    return requestGraphQL<DashboardPayload>(DASHBOARD_QUERY, undefined, token);
  });

  const loadProfile = $(
    async (token: string | null, silent = false): Promise<void> => {
      if (!token) {
        currentUser.value = null;
        if (!silent) {
          feedback.value = "Please log in to manage todos.";
        }
        return;
      }

      try {
        const result = await requestGraphQL<{ me: UserProfile }>(
          ME_QUERY,
          undefined,
          token,
        );
        currentUser.value = result.me;
      } catch {
        currentUser.value = null;
        authToken.value = null;
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("todo_token");
        }
        if (!silent) {
          feedback.value = "Session expired. Please log in again.";
        }
      }
    },
  );

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(() => {
    if (typeof window === "undefined") return;
    const storedToken = window.localStorage.getItem("todo_token");
    if (storedToken) {
      authToken.value = storedToken;
      loadProfile(storedToken, true);
    }
  });

  const runMutation = $(
    async (query: string, variables?: Record<string, unknown>) => {
      if (!authToken.value) {
        feedback.value = "You must be logged in to perform this action.";
        return;
      }
      isMutating.value = true;
      feedback.value = null;
      try {
        await requestGraphQL(query, variables, authToken.value);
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

  const handleAuthSubmit = $(
    async (event: QwikSubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      authFeedback.value = null;
      authLoading.value = true;

      try {
        const input = {
          email: authEmail.value.trim(),
          password: authPassword.value,
        };

        const mutation =
          authMode.value === "login" ? LOGIN_MUTATION : REGISTER_MUTATION;
        const key = authMode.value === "login" ? "login" : "register";

        const result = await requestGraphQL<{ [key: string]: AuthResponse }>(
          mutation,
          { input },
        );

        const payload = result[key];
        authToken.value = payload.accessToken;
        currentUser.value = payload.user;
        if (typeof window !== "undefined") {
          window.localStorage.setItem("todo_token", payload.accessToken);
        }
        authPassword.value = "";
        authFeedback.value = null;
        feedback.value = null;
        refreshSignal.value++;
      } catch (error) {
        authFeedback.value =
          error instanceof Error ? error.message : "Authentication failed.";
      } finally {
        authLoading.value = false;
      }
    },
  );

  const handleLogout = $(() => {
    authToken.value = null;
    currentUser.value = null;
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("todo_token");
    }
    refreshSignal.value++;
  });

  const handleCreate = $(
    async (event: QwikSubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!authToken.value) {
        feedback.value = "Please log in to add todos.";
        return;
      }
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
          Qwik renders the UI, NestJS exposes a JWT-protected GraphQL API, and Neon
          Postgres keeps every task in sync.
        </p>
        <span class="endpoint">{GRAPHQL_ENDPOINT}</span>
      </article>

      <article class="panel form-panel">
        <div class="status-row">
          <span class="status-chip">
            {currentUser.value ? `Signed in as ${currentUser.value.email}` : "Guest"}
          </span>
          {currentUser.value ? (
            <button class="text-link" type="button" onClick$={handleLogout}>
              Log out
            </button>
          ) : (
            <span class="muted">Log in to sync todos with Neon.</span>
          )}
        </div>

        {!currentUser.value && (
          <form preventdefault:submit onSubmit$={handleAuthSubmit} class="auth-form">
            <div class="auth-toggle">
              <button
                type="button"
                class={{ "pill-btn": true, active: authMode.value === "login" }}
                onClick$={() => (authMode.value = "login")}
              >
                Log in
              </button>
              <button
                type="button"
                class={{ "pill-btn": true, active: authMode.value === "register" }}
                onClick$={() => (authMode.value = "register")}
              >
                Register
              </button>
            </div>
            <input
              class="todo-input"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={authEmail.value}
              onInput$={(event) =>
                (authEmail.value = (event.target as HTMLInputElement).value)
              }
              required
            />
            <input
              class="todo-input"
              type="password"
              name="password"
              placeholder="Your password"
              value={authPassword.value}
              onInput$={(event) =>
                (authPassword.value = (event.target as HTMLInputElement).value)
              }
              required
              minLength={6}
            />
            <button class="primary-btn" type="submit" disabled={authLoading.value}>
              {authLoading.value
                ? "Please wait…"
                : authMode.value === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
            {authFeedback.value && <p class="error-banner">{authFeedback.value}</p>}
          </form>
        )}

        {currentUser.value && (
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
        )}

        {feedback.value && <p class="error-banner">{feedback.value}</p>}
      </article>

      <article class="panel todos-panel">
        <Resource
          value={todosResource}
          onPending={() => (
            currentUser.value ? (
              <div class="skeleton-list">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} class="skeleton-line" />
                ))}
              </div>
            ) : (
              <div class="empty-state">Log in to load your todos.</div>
            )
          )}
          onRejected={(error) => (
            <p class="error-banner">{error.message}</p>
          )}
          onResolved={(data) => (
            <>
              {currentUser.value ? (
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
              ) : (
                <div class="empty-state">
                  Sign in to see your synced todos and stats.
                </div>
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
        "Full-stack todo app powered by Qwik, Nest GraphQL, JWT auth, and Neon Postgres.",
    },
  ],
};
