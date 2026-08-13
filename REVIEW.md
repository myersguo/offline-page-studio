# Review And Refactor Notes

## 原始状态

原始 `/tmp/kkk/index.html` 只有一个 Vite HTML 壳：

- 引用了不存在的 `/src/main.tsx`，因此页面无法运行。
- 没有模板、编辑器、预览或导出实现，无法验证“离线独立 HTML”承诺。
- 绝对入口路径 `/src/main.tsx` 不适合 GitHub Pages 的项目子路径部署。
- 没有测试、构建配置、文档或发布工作流。

## 重构目标

生成器工程和生成结果采用两条不同边界：

- **生成器工程**：React + TypeScript + Vite，多文件、可测试、方便添加模板。
- **生成结果**：单个完整 `.html`，CSS 和行为内联，无 CDN、Web Font、外链脚本或远程图片，可通过 `file://` 离线打开。

## 架构

```text
src/types.ts                 模板协议和项目 JSON 协议
src/templates/*.ts           独立模板实现
src/templates/index.ts       模板注册表
src/components/FieldEditor   根据字段 schema 自动生成编辑器
src/App.tsx                  状态、预览、导入和导出
src/lib/html.ts              转义、颜色校验、文件下载
```

每个模板自带：

1. 稳定 ID 和展示元数据。
2. 字段 schema。
3. 完整默认值。
4. 纯函数 `render(values) => completeHtmlDocument`。

编辑器核心不包含任何特定模板字段。新增模板只新增模块并注册，不需要修改表单或导出流程。

## 安全和一致性边界

- 所有文本进入模板前都经过 HTML 转义。
- CSS 颜色只接受六位十六进制值，其他输入回退到模板默认值。
- 预览使用 `sandbox=""` 的 `iframe.srcdoc`，不授予脚本或同源权限。
- 预览、源码视图和下载共享同一个 `generatedHtml` 字符串。
- 项目 JSON 导入验证版本、模板 ID 和字段值类型。

## 验证

- 模板注册表测试：ID 唯一、字段默认值完整。
- 每个模板测试：完整 HTML、内联样式、无外部依赖。
- 注入测试：脚本型文本被转义，CSS URL 注入被拒绝。
- UI 测试：模板切换、schema 字段更新、预览和源码一致。
- Chrome/CDP：`320/375/414/768/1280` 五档宽度检查宿主和导出页。
- 导出文件通过 `file://` 打开，检查横向溢出、运行时错误和网络请求。
