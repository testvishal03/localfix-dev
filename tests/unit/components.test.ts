import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button } from "../../src/components/ui/button";

describe("Button", () => {
  it("renders a semantic button with its variant and label", () => {
    const html = renderToStaticMarkup(createElement(Button, { variant: "secondary" }, "Continue"));
    expect(html).toContain("<button");
    expect(html).toContain("button-secondary");
    expect(html).toContain("Continue");
  });
  it("preserves disabled state", () => {
    expect(renderToStaticMarkup(createElement(Button, { disabled: true }, "Unavailable"))).toContain("disabled");
  });
});
