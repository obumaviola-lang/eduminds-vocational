@echo off
cd /d c:\Users\h\eduminds-vocational
git add frontend/web/src/components/ResourceHub.tsx
git commit -m "fix: close unclosed JSX tags in ResourceHub.tsx - missing </div> and </div> caused Netlify build failure"
git push origin main
