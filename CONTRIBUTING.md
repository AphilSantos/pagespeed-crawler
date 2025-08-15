# Contributing to PageSpeed Crawler

Thank you for your interest in contributing to PageSpeed Crawler! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites
- Node.js 18 or higher
- Git
- Google Cloud account (for PageSpeed Insights API testing)

### Development Setup
1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/yourusername/pagespeed-crawler.git
   cd pagespeed-crawler
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create your `.env` file:
   ```bash
   cp .env.example .env
   # Add your PageSpeed Insights API key
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

## 🛠️ Development Guidelines

### Code Style
- Use consistent indentation (2 spaces)
- Follow existing naming conventions
- Add comments for complex logic
- Keep functions focused and small

### File Structure
```
src/
├── crawler.js      # Web crawling logic
├── pagespeed.js    # PageSpeed Insights API integration
└── database.js     # SQLite database operations

public/
├── index.html      # Frontend HTML
└── app.js         # Frontend JavaScript

server.js          # Express server setup
```

### Database Changes
- Always provide migration logic for schema changes
- Test with existing data
- Update documentation for new tables/columns

### API Changes
- Maintain backward compatibility when possible
- Document new endpoints in README
- Add proper error handling

## 🧪 Testing

### Manual Testing
1. Test crawling with different website types
2. Verify PageSpeed API integration
3. Check database operations
4. Test error handling scenarios

### Test Cases to Cover
- Valid and invalid URLs
- Large websites (50+ pages)
- Network timeouts
- API rate limiting
- Database errors

## 📝 Pull Request Process

1. **Create a Feature Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Your Changes**
   - Write clear, focused commits
   - Follow the existing code style
   - Add/update documentation as needed

3. **Test Your Changes**
   - Test manually with different scenarios
   - Ensure no breaking changes
   - Verify database migrations work

4. **Commit Your Changes**
   ```bash
   git add .
   git commit -m "Add: Brief description of your changes"
   ```

5. **Push and Create PR**
   ```bash
   git push origin feature/your-feature-name
   ```
   Then create a Pull Request on GitHub

### PR Requirements
- Clear description of changes
- Reference any related issues
- Include testing steps
- Update documentation if needed

## 🐛 Bug Reports

When reporting bugs, please include:
- Steps to reproduce
- Expected vs actual behavior
- Environment details (OS, Node.js version)
- Error messages/logs
- Screenshots if applicable

Use the bug report template:
```markdown
**Bug Description**
A clear description of the bug.

**Steps to Reproduce**
1. Go to '...'
2. Click on '...'
3. See error

**Expected Behavior**
What you expected to happen.

**Screenshots**
If applicable, add screenshots.

**Environment**
- OS: [e.g. Windows 10]
- Node.js: [e.g. 18.17.0]
- Browser: [e.g. Chrome 91]
```

## 💡 Feature Requests

For feature requests, please:
- Check if it already exists in issues
- Describe the problem you're solving
- Explain your proposed solution
- Consider implementation complexity

## 🔧 Common Development Tasks

### Adding New Metrics
1. Update `src/pagespeed.js` to extract the metric
2. Add database column in `src/database.js`
3. Update frontend display in `public/app.js`
4. Add scoring thresholds if applicable

### Modifying Crawler Behavior
1. Edit `src/crawler.js`
2. Test with various website structures
3. Consider performance implications
4. Update configuration documentation

### Database Schema Changes
1. Add migration logic in `src/database.js`
2. Test with existing data
3. Update query functions
4. Document new schema in README

## 📚 Resources

- [PageSpeed Insights API Documentation](https://developers.google.com/speed/docs/insights/v5/get-started)
- [Lighthouse Scoring Guide](https://web.dev/performance-scoring/)
- [Core Web Vitals](https://web.dev/vitals/)
- [SQLite Documentation](https://www.sqlite.org/docs.html)

## 🤝 Code of Conduct

- Be respectful and inclusive
- Focus on constructive feedback
- Help others learn and grow
- Maintain a positive environment

## 📞 Getting Help

- 💬 **Discussions**: Use GitHub Discussions for questions
- 🐛 **Issues**: Report bugs via GitHub Issues
- 📧 **Email**: Contact maintainers directly for sensitive issues

## 🎉 Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes for significant contributions
- GitHub contributor graphs

Thank you for contributing to PageSpeed Crawler! 🚀