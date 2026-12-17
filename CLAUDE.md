# Brett's Bun monorepo

Use Bun 1.4.5 from the root. Run `bun install --frozen-lockfile`.
Keep one root bun.lock for apps/* and packages/*. Keep deployment settings in each app.

The default workspace is [boots.lol](apps/blog/README.md).
Use `bun run dev`, `bun run format`, and `bun run verify`.
See [Cloudflare setup](apps/blog/docs/DEPLOY.md) for personal direnv credentials and local preview.
Keep drafts out of production files. Keep the existing paths and [design](apps/blog/docs/DESIGN_SYSTEM.md) unless requested otherwise.

The other apps are codex-voice-learning, distraction and share.
Run their scripts separately. Keep their tooling and deployments independent.

## FP Issue Tracking

This project uses **fp** for issue tracking. AI agents must follow these rules.

### Task Tracking

- Use `fp issue` for all task tracking - do not use built-in todo tools
- Create subissues with `--parent` flag - never use markdown checklists (`- [ ]`)
- Break work into atomic tasks (1-3 hours each)

### Work Session Flow

1. `fp issue list --status todo` - find available work
2. `fp issue update --status in-progress <id>` - claim it before starting
3. Work and commit frequently
4. `fp comment <id> "progress..."` - log at every milestone
5. `fp issue assign <id> --rev <commit>` - attach commits to the issue
6. `fp issue update --status done <id>` - mark complete when finished

### Commit Discipline

- Commit early and often with descriptive messages
- Always commit before session ends
- Always commit before context compaction

### Progress Logging

- Run `fp comment <id> "..."` at every milestone
- Log after significant commits
- Always leave a final comment before ending session

### Commands Reference

```bash
fp tree                    # View issue hierarchy
fp issue list --status X   # Filter by status (todo/in-progress/done)
fp issue create --title "..." --parent X
fp issue update --status X <id>
fp issue assign <id> --rev X # Attach commit(s) to issue
fp comment <id> "message"
fp issue diff <id>         # See changes since task started
fp context <id>            # Load full issue context
```
