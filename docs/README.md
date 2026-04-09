# Shell MCP Documentation Website

This directory contains the GitHub Pages documentation website for the Shell MCP Server project.

## 📁 Structure

```
docs/
├── index.html          # Main documentation page
├── css/
│   └── style.css       # Comprehensive styling
├── js/
│   └── main.js         # Interactive features
├── _config.yml         # Jekyll configuration
└── README.md           # This file
```

## 🚀 Deployment

This site is designed to be deployed on GitHub Pages.

### Enable GitHub Pages

1. Go to your repository on GitHub
2. Navigate to **Settings** → **Pages**
3. Under **Source**, select:
   - **Branch**: `main` (or your default branch)
   - **Folder**: `/docs`
4. Click **Save**
5. Your site will be available at: `https://lucivuc.github.io/shell-mcp/`

### Custom Domain (Optional)

To use a custom domain:

1. Add a `CNAME` file to this directory with your domain name
2. Configure your DNS settings with your domain provider
3. Update the repository settings on GitHub

## 🎨 Features

### Interactive Elements

- **Responsive Navigation**: Mobile-friendly hamburger menu
- **Tab System**: Organized use cases by user type
- **Smooth Scrolling**: Seamless navigation between sections
- **Back to Top Button**: Quick navigation to top of page
- **Code Copy Buttons**: One-click code snippet copying
- **Scroll Animations**: Fade-in effects as elements come into view

### Design

- **Modern UI**: Clean, professional design with gradient accents
- **Accessibility**: ARIA labels, semantic HTML, keyboard navigation support
- **Mobile Responsive**: Fully responsive design for all screen sizes
- **Font Awesome Icons**: Professional iconography throughout
- **Google Fonts**: Inter for text, Fira Code for code blocks

### Sections

1. **Hero Section**: Project overview with quick stats
2. **Quick Info**: Key features and compatibility at a glance
3. **Disclaimer**: Comprehensive legal and safety warnings
4. **Use Cases**: Real-world scenarios organized by user type
5. **Setup Guide**: Step-by-step Claude Desktop integration
6. **Examples**: Detailed conversation examples
7. **Tips**: Communication and safety best practices
8. **Tools Reference**: Complete documentation of all 7 tools
9. **Security**: Sandbox features, rate limiting, path protection, audit logging, and production recommendations
10. **Transports & Configuration**: stdio, SSE, Streamable HTTP transports and environment variable reference
11. **Developers**: Links to source code and contribution guidelines

## 🛠️ Local Development

To test the site locally:

### Option 1: Simple HTTP Server (Python)

```bash
# Navigate to the docs directory
cd docs

# Python 3
python3 -m http.server 8000

# Then open: http://localhost:8000
```

### Option 2: Simple HTTP Server (Node.js)

```bash
# Install http-server globally
npm install -g http-server

# Navigate to the docs directory
cd docs

# Start server
http-server -p 8000

# Then open: http://localhost:8000
```

### Option 3: VS Code Live Server

1. Install the "Live Server" extension in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"

### Option 4: Jekyll (GitHub Pages Compatible)

```bash
# Install Jekyll (requires Ruby)
gem install bundler jekyll

# Navigate to the project root
cd ..

# Serve the site
bundle exec jekyll serve --source docs

# Then open: http://localhost:4000
```

## 📝 Updating Content

### HTML Content (`index.html`)

- All content is in a single HTML file for simplicity
- Update sections directly in the HTML
- Maintain semantic HTML structure for accessibility

### Styling (`css/style.css`)

- CSS uses custom properties (CSS variables) defined in `:root`
- Color scheme:
  - Primary: `#3b82f6` (blue)
  - Secondary: `#8b5cf6` (purple)
  - Success: `#10b981` (green)
  - Warning: `#f59e0b` (yellow/orange)
  - Danger: `#ef4444` (red)
- Modify variables for quick theme changes

### JavaScript (`js/main.js`)

- Mobile menu toggle
- Tab switching
- Smooth scrolling
- Back to top button
- Code copy functionality
- Scroll animations
- Accessibility enhancements

## 🔐 Security Considerations

The documentation site itself:

- Uses CDN resources (Font Awesome, Google Fonts) with integrity checks where available
- External links open in new tabs with `rel="noopener noreferrer"`
- No server-side code or backend dependencies
- Static files only - safe for GitHub Pages

## 📱 Browser Support

- **Modern Browsers**: Full support for Chrome, Firefox, Safari, Edge (latest versions)
- **Mobile**: Fully responsive design for iOS and Android
- **Legacy Support**: Basic functionality on older browsers with graceful degradation

## 🎯 Performance

- Optimized CSS with minimal specificity
- JavaScript loaded at end of document
- Lazy loading for animations using Intersection Observer
- Minimal external dependencies
- Fast load times suitable for GitHub Pages

## 🐛 Troubleshooting

### Site not showing up on GitHub Pages

1. Check that GitHub Pages is enabled in repository settings
2. Verify the branch and folder (`/docs`) are correct
3. Wait a few minutes for GitHub to build and deploy
4. Check for build errors in repository Actions tab

### Styling issues

1. Clear browser cache
2. Verify `style.css` loaded correctly (check browser dev tools)
3. Check for CSS syntax errors

### JavaScript not working

1. Check browser console for errors
2. Verify `main.js` loaded correctly
3. Ensure Font Awesome CDN is accessible

## 📄 License

This documentation website is part of the Shell MCP project and is licensed under the MIT License. See the main project [README](../README.md) for details.

## 🤝 Contributing

To contribute to the documentation:

1. Fork the repository
2. Make changes to files in the `docs/` directory
3. Test locally before submitting
4. Submit a pull request with a clear description of changes

---

**Note**: This is a static documentation site. For the actual Shell MCP code, see the main project directory.
