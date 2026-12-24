# GitHub Integration Guide

## Overview

WebHub connects with GitHub using OAuth 2.0 and the GitHub REST API (`https://api.github.com`).

## Scope & Access
- Scope requested: `read:user`, `repo`
- User access tokens are encrypted before storage.
- Client ID & Client Secret remain strictly on the Express backend server.

## API Caching & Rate Limit Handling
- GitHub API responses for repository trees and raw file contents are cached temporarily (5-15 minute TTL) to respect GitHub API rate limits (5,000 requests/hr for authenticated users).
- ETag headers are leveraged for conditional requests.
