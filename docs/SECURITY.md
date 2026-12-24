# Security Policies & Hardening

1. **Authentication & Password Hashing**: Passwords hashed using `bcryptjs` with salt rounds = 10.
2. **JWT Session Management**: Tokens signed with high-entropy secret, transmitted via HttpOnly cookies or Authorization header.
3. **Input Validation**: All API request bodies and query parameters validated with `Zod` schemas.
4. **XSS Prevention**: README Markdown rendered via DOMPurify / sanitized markdown parser.
5. **Live Preview Isolation**: `iframe` elements use strict `sandbox` attribute sets.
6. **Rate Limiting**: Express backend uses `express-rate-limit` middleware on sensitive routes.
