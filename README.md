# Offline Page Studio

一个可扩展的离线单页生成器。编辑器使用 React + TypeScript 构建；它生成的每个页面仍是一个可以直接双击打开、没有外部依赖的独立 `.html` 文件。

## 本地开发

```bash
npm install
npm run dev
```

验证：

```bash
npm test
npm run build
```

## 新增模板

模板协议位于 `src/types.ts`。新增模板只需要：

1. 在 `src/templates/` 新建一个实现 `TemplateDefinition` 的模块。
2. 声明模板 ID、名称、字段 schema、默认值和 `render(values)`。
3. 在 `src/templates/index.ts` 注册模板。
4. 运行测试，确认字段默认值齐全且输出不包含外部资源。

`render` 必须返回完整 HTML 文档。所有用户输入需要先转义；颜色等进入 CSS 的值需要白名单校验。不要在导出页面中引用 CDN、Web Font、外链脚本或远程图片。

## 两种导出

- **下载 HTML**：最终交付物。独立、离线、零外链。
- **导出项目**：可再次导入编辑器的 JSON 配置，包含模板 ID 和字段值。

预览 `iframe.srcdoc`、源码视图和 HTML 下载使用完全相同的生成字符串。

## GitHub Pages

仓库包含 `.github/workflows/deploy-pages.yml`：

1. 在 GitHub 创建空仓库。
2. 将本目录初始化为 Git 仓库并推送到 `main`。
3. 在仓库 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**。
4. 推送后工作流会执行测试、构建并发布 `dist/`。

Vite 使用相对资源路径（`base: "./"`），因此同时支持用户主页和项目子路径形式的 GitHub Pages。
