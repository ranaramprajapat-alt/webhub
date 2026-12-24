# WebHub REST API Documentation

Base URL: `/api`

## 1. Authentication Endpoints

### `POST /api/auth/register`
Creates a new user account.
- **Request Body**:
  ```json
  {
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123",
    "displayName": "John Doe"
  }
  ```
- **Response** `201 Created`: Returns user object & auth token.

### `POST /api/auth/login`
Authenticates a user.
- **Request Body**:
  ```json
  {
    "email": "john@example.com",
    "password": "password123"
  }
  ```
- **Response** `200 OK`: Returns user object & sets auth token cookie / return JWT.

### `POST /api/auth/logout`
Clears session token.

### `GET /api/auth/me`
Retrieves currently authenticated user profile.

---

## 2. GitHub Integration Endpoints

### `GET /api/github/connect`
Initiates GitHub OAuth flow redirecting to GitHub authorization page.

### `GET /api/github/callback`
GitHub OAuth redirect callback to exchange authorization code for access token.

### `GET /api/github/repos`
Fetches authenticated user's repositories from GitHub.
- **Query Params**: `search`, `page`, `per_page`

### `GET /api/github/repos/:owner/:repo`
Fetches detailed repository metadata (languages, topics, default branch, stars, README).

### `GET /api/github/repos/:owner/:repo/tree`
Fetches default branch file tree for Monaco Code Viewer.

### `GET /api/github/repos/:owner/:repo/file?path=src/App.tsx`
Retrieves raw file content for code viewer.

---

## 3. Project Management Endpoints

### `GET /api/projects`
Lists public projects with filtering and sorting.
- **Query Params**: `search`, `category`, `technology`, `sort` (`trending`, `latest`, `popular`, `liked`), `page`, `limit`

### `POST /api/projects`
Imports a GitHub repository as a WebHub project.
- **Request Body**:
  ```json
  {
    "githubRepoId": "12345678",
    "githubOwner": "johndoe",
    "githubRepoName": "awesome-portfolio",
    "githubUrl": "https://github.com/johndoe/awesome-portfolio",
    "defaultBranch": "main",
    "title": "Awesome Portfolio Website",
    "description": "A modern developer portfolio built with React & Tailwind.",
    "thumbnailUrl": "https://example.com/thumb.png",
    "liveUrl": "https://johndoe.github.io/awesome-portfolio/",
    "categoryId": "cat_portfolio",
    "visibility": "PUBLIC",
    "technologies": ["React", "TypeScript", "Tailwind CSS"],
    "tags": ["portfolio", "web-design", "frontend"]
  }
  ```

### `GET /api/projects/:id`
Retrieves detailed project metadata, owner information, like/bookmark status, and view count.

### `PATCH /api/projects/:id`
Updates project metadata (Title, Description, Live URL, Visibility, Tags, Technologies).

### `DELETE /api/projects/:id`
Deletes a project (Owner or Admin authorization required).

### `POST /api/projects/:id/sync`
Triggers an on-demand GitHub sync for repository metadata (stars, forks, language, topics, README).

---

## 4. Social & Community Endpoints

### `POST /api/projects/:id/like` / `DELETE /api/projects/:id/like`
Toggles project like status for authenticated user.

### `POST /api/projects/:id/bookmark` / `DELETE /api/projects/:id/bookmark`
Toggles project bookmark status.

### `GET /api/projects/:id/comments` & `POST /api/projects/:id/comments`
Retrieves and posts comments on a project.

### `DELETE /api/comments/:id`
Deletes a comment (Author or Admin).

---

## 5. Creator & Admin Endpoints

### `GET /api/users/:username` & `GET /api/users/:username/projects`
Public user profile & showcase.

### `GET /api/admin/users`, `GET /api/admin/projects`, `GET /api/admin/reports`
Admin moderation tools.

### `PATCH /api/admin/users/:id/status` & `PATCH /api/admin/projects/:id/status`
Suspend/restore users, feature/hide projects.
