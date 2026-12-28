# GitHub Setup & Deployment Guide

## Step 1: Push to GitHub

### Create a GitHub Repository

1. Go to [GitHub.com](https://github.com) and sign in
2. Click the "+" icon in the top right corner
3. Select "New repository"
4. Name it (e.g., `carpool-app`)
5. Choose Public or Private
6. **DO NOT** initialize with README, .gitignore, or license (we already have these)
7. Click "Create repository"

### Push Your Code

After creating the repository, GitHub will show you commands. Run these in your terminal:

```bash
cd carpool-app
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git branch -M main
git push -u origin <your-branch>
```

Replace `YOUR_USERNAME` and `YOUR_REPO_NAME` with your actual GitHub username and repository name.

## Step 2: Deploy Your App

You have several options to deploy and run your app:

### Option A: Deploy to Railway (optional)

1. Go to [Railway.app](https://railway.app)
2. Sign up with GitHub
3. Click "New Project"
4. Select "Deploy from GitHub repo"
5. Choose your carpool-app repository
6. Add environment variables:
   - `DB_HOST` = your MySQL host (or use Railway's MySQL addon)
   - `DB_USER` = your MySQL username
   - `DB_PASSWORD` = your MySQL password
   - `DB_NAME` = carpool_db
   - `DB_PORT` = 3306
   - `JWT_SECRET` = your secret key
   - `PORT` = (Railway will set this automatically)
7. Railway will automatically deploy your app
8. You'll get a live URL like: `https://your-app.railway.app`

### Option B: Deploy to Render

1. Go to [Render.com](https://render.com)
2. Sign up with GitHub
3. Click "New +" â†’ "Web Service"
4. Connect your GitHub repository
5. Settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add environment variables (same as Railway)
7. Deploy!

### Option C: Deploy to Heroku (paid platform)

1. Install Heroku CLI: https://devcenter.heroku.com/articles/heroku-cli
2. Login: `heroku login`
3. Create app: `heroku create your-app-name`
5. Provision a currently available MySQL add-on, then configure DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, and DB_PORT as app config variables.
5. Set environment variables:
   ```bash
   heroku config:set JWT_SECRET=your_secret_key
   ```
6. Deploy: `git push heroku main`

### Option D: Run Locally

To run locally on your machine:

1. Make sure MySQL is installed and running
2. Create a `.env` file in the `carpool-app` directory:
   ```env
   DB_HOST=localhost
   DB_USER=root
DB_PASSWORD=
   DB_NAME=carpool_db
   DB_PORT=3306
JWT_SECRET=
   PORT=3124
   ```
3. Install dependencies: `npm install`
4. Start the server: `npm start`
5. Open: `http://localhost:3124`

## Important Notes

- **Never commit your `.env` file** - it contains sensitive information
- The `.gitignore` file already excludes `node_modules` and `.env`
- For production, use a strong `JWT_SECRET` (not the default one)
- Make sure your MySQL database is accessible from your deployment platform

## Quick Links

- **GitHub**: https://github.com
- **Railway**: https://railway.app
- **Render**: https://render.com
- **Heroku**: https://heroku.com

Railway's Free plan currently has a monthly usage allowance and services sleep when idle. Check its current plan limits before deploying.
