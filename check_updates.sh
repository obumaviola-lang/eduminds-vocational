#!/bin/bash
echo "Checking for cloud updates..."
git fetch origin
LOCAL=$(git rev-parse @)
REMOTE=$(git rev-parse @{u})

if [ $LOCAL = $REMOTE ]; then
    echo "✅ Your laptop is already up to date."
elif [ $LOCAL = $(git merge-base @ @{u}) ]; then
    echo "Updating your code from the cloud..."
    git pull
    echo "🚀 Update complete!"
else
    echo "⚠️ Warning: You have unsaved changes on both laptops (Conflict potential)."
fi