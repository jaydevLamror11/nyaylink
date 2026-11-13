# After launch

- **Language-aware layout without forcing dynamic rendering.** `layout.tsx` calls `resolveLocale()` (reads the language cookie), so every route renders on demand and no page can be cached as a whole. Move the language choice to something static (a path segment such as `/hi/...`, or a client-side switch over statically rendered pages) so public pages (`/`, `/discover`, `/lawyers/[slug]`) can be cached in full, at the edge. Expected gain: lower first-byte time and far fewer API and Redis requests.
