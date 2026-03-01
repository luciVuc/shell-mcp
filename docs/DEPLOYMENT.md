# GitHub Pages Deployment Guide

Complete guide to deploying the Shell MCP documentation website on GitHub Pages.

## 📋 Prerequisites

- GitHub account
- Repository containing the Shell MCP project
- The `docs/` folder in your repository

## 🚀 Quick Start (5 minutes)

### Step 1: Push to GitHub

Make sure your repository with the `docs/` folder is pushed to GitHub:

```bash
git add docs/
git commit -m "Add GitHub Pages documentation website"
git push origin main
```

### Step 2: Enable GitHub Pages

1. Go to your repository on GitHub
2. Click on **Settings** (top navigation)
3. Scroll down and click on **Pages** (left sidebar)
4. Under **Source**:
   - Select branch: `main` (or your default branch)
   - Select folder: `/docs`
   - Click **Save**

### Step 3: Wait for Deployment

- GitHub will start building your site automatically
- This usually takes 1-3 minutes
- You'll see a green checkmark when it's ready
- Your site will be available at: `https://luciVuc.github.io/shell-mcp/`

### Step 4: Update Links in Files

Before deploying, update the placeholder links in these files:

#### `docs/_config.yml`

```yaml
url: "https://luciVuc.github.io"
repository: "luciVuc/shell-mcp"
```

#### `docs/404.html`

```html
<a href="https://github.com/luciVuc/shell-mcp" ...></a>
```

Replace with your actual GitHub username if needed.

#### `docs/index.html`

- GitHub repository links already updated
- Username references updated to luciVuc

## 🎨 Customization Options

### Option 1: Use Jekyll Processing

If you want GitHub Pages to process your site with Jekyll:

1. Keep the `_config.yml` file as is
2. Customize Jekyll settings in `_config.yml`
3. GitHub Pages will automatically use Jekyll

### Option 2: Bypass Jekyll (Static Files Only)

If you want to serve pure HTML/CSS/JS without Jekyll processing:

1. Create a `.nojekyll` file in the `docs/` folder:
   ```bash
   touch docs/.nojekyll
   ```
2. Commit and push this file
3. GitHub will serve your files directly without processing

**Recommendation**: Use the static files approach (Option 2) since the site is already complete HTML/CSS/JS.

## 🌐 Custom Domain Setup

### Using a Custom Domain

If you want to use your own domain (e.g., `docs.yourdomain.com`):

#### Step 1: Create CNAME File

Create a file named `CNAME` in the `docs/` folder:

```bash
echo "docs.yourdomain.com" > docs/CNAME
```

#### Step 2: Configure DNS

Add these DNS records with your domain provider:

**For subdomain (docs.yourdomain.com):**

```
Type: CNAME
Name: docs
Value: luciVuc.github.io
TTL: 3600
```

**For root domain (yourdomain.com):**

```
Type: A
Name: @
Value: 185.199.108.153
Value: 185.199.109.153
Value: 185.199.110.153
Value: 185.199.111.153
```

#### Step 3: Enable Custom Domain in GitHub

1. Go to repository **Settings** → **Pages**
2. Enter your custom domain in the **Custom domain** field
3. Click **Save**
4. Wait for DNS check to complete
5. Enable **Enforce HTTPS** (recommended)

## 🔧 Troubleshooting

### Site Shows 404

**Problem**: Site shows "404 - Page Not Found"

**Solutions**:

- Wait 5-10 minutes after enabling GitHub Pages
- Check that `/docs` folder exists in your repository
- Verify index.html exists in the docs folder
- Check GitHub Actions tab for build errors

### Styling Looks Broken

**Problem**: Page loads but CSS/JS not working

**Solutions**:

- Check browser console for errors
- Verify file paths in index.html are correct
- If using Jekyll, check that CSS/JS paths don't start with `/`
- Clear browser cache and hard refresh (Ctrl+Shift+R)

### Changes Not Showing Up

**Problem**: Made updates but site still shows old version

**Solutions**:

- Wait 1-3 minutes for GitHub to rebuild
- Check the Actions tab to see if deployment completed
- Clear browser cache
- Try incognito/private browsing mode

### Jekyll Build Failed

**Problem**: GitHub Actions shows build errors

**Solutions**:

- Check the Actions tab for error details
- Validate `_config.yml` syntax
- Consider using `.nojekyll` to bypass Jekyll
- Check for unsupported file names or characters

## 📊 Monitoring Your Site

### View Deployment Status

1. Go to your repository
2. Click on **Actions** tab
3. See the latest "pages build and deployment" workflow
4. Green checkmark = successful deployment
5. Red X = failed deployment (click for details)

### Check Traffic

GitHub Pages provides basic analytics:

1. Go to **Insights** → **Traffic**
2. View visitors and page views
3. See top referring sites

## 🔐 Security Best Practices

### HTTPS

- Always enable "Enforce HTTPS" in GitHub Pages settings
- GitHub provides free SSL certificates
- Required for modern browser features

### Content Security

- Don't commit sensitive data or API keys
- Use environment variables for sensitive config
- Review all content before making repository public

### CNAME Protection

- Enable "Enforce HTTPS" to prevent CNAME takeover
- Keep your domain's DNS records up to date
- Monitor domain renewal dates

## 🚀 Performance Optimization

### Current Setup

The site is already optimized with:

- Minified CSS (can be further compressed)
- Efficient JavaScript
- CDN resources for fonts and icons
- Responsive images strategy

### Further Optimization

**Enable Compression:**

- GitHub Pages automatically serves gzip-compressed files

**Optimize Images** (if you add any):

```bash
# Install image optimization tools
npm install -g imagemin-cli

# Optimize images
imagemin images/*.{jpg,png} --out-dir=images/
```

**Minify Files:**

```bash
# Install minification tools
npm install -g clean-css-cli uglify-js html-minifier

# Minify CSS
cleancss -o css/style.min.css css/style.css

# Minify JavaScript
uglifyjs js/main.js -o js/main.min.js

# Minify HTML
html-minifier --collapse-whitespace --remove-comments \
  --minify-css true --minify-js true \
  index.html -o index.min.html
```

Then update your HTML to reference the minified files.

## 📱 Testing on Multiple Devices

### Browser Testing

Test on:

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

### Responsive Testing

Use browser DevTools responsive mode:

1. Open DevTools (F12)
2. Click device toolbar icon (Ctrl+Shift+M)
3. Test different screen sizes

### Online Testing Tools

- [BrowserStack](https://www.browserstack.com/) - Real device testing
- [Responsively App](https://responsively.app/) - All screen sizes at once
- [Mobile-Friendly Test](https://search.google.com/test/mobile-friendly) - Google's tool

## 📈 SEO Optimization

### Current Setup

The site includes:

- Semantic HTML5 structure
- Meta descriptions
- Open Graph tags
- Proper heading hierarchy

### Enhance SEO

**Add sitemap.xml:**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://luciVuc.github.io/shell-mcp/</loc>
    <lastmod>2024-01-01</lastmod>
    <priority>1.0</priority>
  </url>
</urlset>
```

**Add robots.txt:**

```
User-agent: *
Allow: /
Sitemap: https://luciVuc.github.io/shell-mcp/sitemap.xml
```

**Submit to search engines:**

- [Google Search Console](https://search.google.com/search-console)
- [Bing Webmaster Tools](https://www.bing.com/webmasters)

## 🔄 Continuous Updates

### Update Workflow

```bash
# 1. Make changes to docs files
nano docs/index.html

# 2. Test locally
cd docs
python3 -m http.server 8000

# 3. Commit and push
git add docs/
git commit -m "Update documentation"
git push origin main

# 4. GitHub automatically rebuilds (1-3 minutes)
```

### Automated Updates

You can set up GitHub Actions to auto-deploy:

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
    paths:
      - "docs/**"

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to GitHub Pages
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./docs
```

## 🎯 Going Live Checklist

Before making your site public:

- [ ] All username placeholders updated
- [ ] Test all navigation links
- [ ] Verify all code examples are correct
- [ ] Check mobile responsiveness
- [ ] Test on multiple browsers
- [ ] Validate HTML/CSS (W3C validators)
- [ ] Enable HTTPS
- [ ] Set up custom domain (optional)
- [ ] Add to repository README
- [ ] Share on social media
- [ ] Submit to search engines

## 📞 Support

If you encounter issues:

1. Check GitHub's [Pages documentation](https://docs.github.com/en/pages)
2. Search [GitHub Community](https://github.community/)
3. Review the docs/README.md file
4. Open an issue in the repository

---

**Deployment Time**: ~5 minutes  
**First Build**: 1-3 minutes  
**Update Builds**: 1-3 minutes

🎉 **Your documentation site will be live at**: `https://luciVuc.github.io/shell-mcp/`
