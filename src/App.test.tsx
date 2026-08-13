import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("Offline Page Studio", () => {
  it("renders the default template and keeps preview equal to source", () => {
    render(<App />);
    const preview = screen.getByTestId("preview");
    const previewSource = preview.getAttribute("srcdoc");

    fireEvent.click(screen.getByRole("tab", { name: "源码" }));
    expect(screen.getByLabelText("生成的 HTML 源码")).toHaveValue(previewSource);
  });

  it("switches templates through the registry-driven UI", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Field Note/ }));

    expect(screen.getByRole("heading", { name: "Field Note" })).toBeInTheDocument();
    expect(screen.getByLabelText("期号 / 日期")).toHaveValue("ISSUE 01 · FIELD NOTES");
    expect(screen.getByTestId("preview").getAttribute("srcdoc")).toContain("ONE PAGE / OFFLINE");
  });

  it("updates the generated document from schema-driven fields", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("页面标题"), {
      target: { value: "A safer <script>alert(1)</script> page" },
    });

    const source = screen.getByTestId("preview").getAttribute("srcdoc") ?? "";
    expect(source).toContain("A safer &lt;script&gt;alert(1)&lt;/script&gt; page");
    expect(source).not.toContain("<script>alert(1)</script>");
  });
});
