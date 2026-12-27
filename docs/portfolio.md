# Publishing to a portfolio

If your repository ever held your own story, do not make it public as it is: the git history keeps the personal context of earlier versions, and the project name can identify someone. Deleting files does not remove them from the history.

Publish a clean copy in a new repository:

```bash
npm run portfolio -- ../presentation-3d
```

First check which name and email you are going to sign with (`git config user.email`): they are visible in the commit.

It only copies what is in git (never `private/`), without history, changes the project name and lists the mentions that remain. Review `example/` and `docs/` before pushing it.
