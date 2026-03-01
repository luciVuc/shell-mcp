# 🚀 Quick Start: Deploy Your Documentation Website

**Goal**: Get your documentation website live on GitHub Pages in 5 minutes.

## ✅ Pre-Deployment Checklist

Before deploying, update these placeholders:

### 1. Update GitHub Username

GitHub username and repository are already configured for: `luciVuc/shell-mcp`

If you want to use a different username:

```bash
# In docs/ folder
grep -r "luciVuc" .
```

Files to update if needed:

- [ ] `index.html` - All GitHub links
- [ ] `_config.yml` - url and repository fields
- [ ] `404.html` - GitHub link
- [ ] `README.md` - Deployment examples

### 2. Update Project Name (if different)

If your repository name is NOT `shell-mcp`, update:

- [ ] `_config.yml` - baseurl field
- [ ] Links in `index.html`

## 🚀 Deployment Steps

### Step 1: Commit and Push

```bash
# From the project root
git add docs/
git commit -m "Add GitHub Pages documentation website"
git push origin main
```

### Step 2: Enable GitHub Pages

1. Go to your repository on GitHub
2. Click **Settings** (top navigation)
3. Click **Pages** (left sidebar)
4. Under **Source**:
   - Branch: `main` (or your default branch)
   - Folder: `/docs`
   - Click **Save**

### Step 3: Wait for Build

- Watch for the green checkmark (1-3 minutes)
- GitHub will display the URL when ready
- URL format: `https://luciVuc.github.io/shell-mcp/`

### Step 4: Verify Deployment

Visit your site and check:

- [ ] Page loads correctly
- [ ] Navigation works
- [ ] Mobile menu works
- [ ] All links work
- [ ] Code copy buttons work
- [ ] Tabs switch properly

## 🎨 Optional: Choose Jekyll or Static

### Option A: Static Files (Recommended)

Keep the `.nojekyll` file (already created):

```bash
# .nojekyll file tells GitHub to serve files as-is
ls -la docs/.nojekyll
```

✅ **Pros**: Faster builds, no Jekyll processing needed  
❌ **Cons**: No Jekyll features

### Option B: Jekyll Processing

Delete `.nojekyll` and use Jekyll:

```bash
rm docs/.nojekyll
git add docs/.nojekyll
git commit -m "Enable Jekyll processing"
git push
```

✅ **Pros**: Can use Jekyll features later  
❌ **Cons**: Slightly slower builds

**Recommendation**: Use Option A (static files) - the site doesn't need Jekyll.

## 🌐 Optional: Custom Domain

If you have a custom domain:

### Step 1: Create CNAME File

```bash
# Use the template
cp docs/CNAME.template docs/CNAME

# Edit with your domain
echo "docs.yourdomain.com" > docs/CNAME
```

### Step 2: Configure DNS

Add DNS record with your provider:

```
Type: CNAME
Name: docs
Value: luciVuc.github.io
TTL: 3600
```

### Step 3: Enable in GitHub

1. Settings → Pages
2. Enter your custom domain
3. Click Save
4. Enable "Enforce HTTPS"

## 🔧 Troubleshooting

### Site Not Loading

- Wait 5-10 minutes after first deployment
- Check **Actions** tab for build status
- Verify `/docs` folder exists in repository
- Check that `index.html` exists in docs/

### Broken Links

- Verify username references are correct (currently set to luciVuc)
- Check that repository name matches
- Verify baseurl in `_config.yml`

### Styling Issues

- Check browser console for errors
- Clear browser cache (Ctrl+Shift+R)
- Verify `css/style.css` exists
- Check that paths are relative, not absolute

### JavaScript Not Working

- Check browser console for errors
- Verify `js/main.js` exists
- Check that Font Awesome CDN is accessible

## 📊 Post-Deployment

### Test Your Site

Try these:

- [ ] Click all navigation links
- [ ] Toggle mobile menu (resize browser)
- [ ] Switch between use case tabs
- [ ] Copy code with copy buttons
- [ ] Scroll and use back-to-top button
- [ ] Test on mobile device
- [ ] Test in different browsers

### Share Your Site

Add to your README:

```markdown
## Documentation

📚 [View Documentation](https://luciVuc.github.io/shell-mcp/)
```

Share on:

- [ ] Twitter/X
- [ ] LinkedIn
- [ ] Reddit
- [ ] Hacker News
- [ ] Dev.to

### Monitor

- [ ] Check GitHub Pages build status
- [ ] Review GitHub Insights → Traffic
- [ ] Check for 404 errors in logs
- [ ] Monitor user feedback

## 🎯 Next Steps

### Immediate

1. Update placeholders
2. Deploy to GitHub Pages
3. Test thoroughly
4. Share with users

### Later

1. Add favicon
2. Add screenshots
3. Set up analytics (optional)
4. Create sitemap.xml
5. Submit to search engines

## 📞 Need Help?

- **Detailed Guide**: See [DEPLOYMENT.md](DEPLOYMENT.md)
- **Website Overview**: See [README.md](README.md)
- **File Inventory**: See [WEBSITE-SUMMARY.md](WEBSITE-SUMMARY.md)
- **GitHub Docs**: https://docs.github.com/en/pages

## ✨ You're Done!

Your professional documentation website is ready to go live!

**Deployment Time**: ~5 minutes  
**Maintenance**: Minimal  
**Cost**: Free

---

**Your site will be at**: `https://luciVuc.github.io/shell-mcp/`

🎉 **Congratulations on your new documentation website!**
