<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Application architecture
- Preserve the imported Noethara app's TanStack routes and shared workspace/saved-template providers so its original interactions remain intact.
- Keep this project's bootstrap, configuration, and repository metadata when importing app source to preserve Lovable compatibility.

- Theme selection uses a shared browser event so navigation and settings stay synchronized; palettes live in global CSS.
- Discover uses explicitly demo script metadata and hands code to the existing workspace; attachment and execution remain simulated rather than external game injection.
