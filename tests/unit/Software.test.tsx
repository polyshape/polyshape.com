import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import Software from "../../src/pages/r_n_d/Software";
import { AppRoutes } from "../../src/lib/common/AppRoutes";

describe("Software page", () => {
  it("renders the main title", () => {
    const { getByText } = render(<Software />);
    expect(getByText(AppRoutes.SOFTWARE.title)).toBeInTheDocument();
  });

  it("applies correct CSS classes", () => {
    const { container } = render(<Software />);
    expect(container.querySelector(".prose")).toBeInTheDocument();
    expect(container.querySelector(".hero__title")).toBeInTheDocument();
    expect(container.querySelectorAll(".software-card")).toHaveLength(2);
  });

  it("expands Konen and loads its Markdown README", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      text: async () => [
        '<p align="center">',
        '  <img src="https://example.com/logo.svg" alt="Konen logo" width="120">',
        "</p>",
        "",
        "# Konen",
        "",
        "Install with `pip install konen`.",
      ].join("\n"),
    }));
    render(<Software />);
    const summary = screen.getByText("Konen").closest("summary");

    expect(summary?.closest("details")).not.toHaveAttribute("open");
    await user.click(summary!);
    expect(summary?.closest("details")).toHaveAttribute("open");
    expect(await screen.findByRole("heading", { name: "Konen" })).toBeVisible();
    expect(screen.getByRole("img", { name: "Konen logo" })).toHaveAttribute(
      "src",
      "https://example.com/logo.svg",
    );
    expect(screen.queryByText(/<p align=/)).not.toBeInTheDocument();
    expect(screen.getByText("pip install konen")).toBeVisible();
    vi.unstubAllGlobals();
  });

  it("expands TopoDBX and loads its reStructuredText README", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      text: async () => [
        "TopoDBX",
        "=======",
        "",
        "A database layer.",
        "",
        "Installation",
        "------------",
        "",
        ".. code-block:: console",
        "",
        "   uv add topodbx",
      ].join("\n"),
    }));
    render(<Software />);

    await user.click(screen.getByText("TopoDBX").closest("summary")!);

    expect(await screen.findByRole("heading", { name: "TopoDBX" })).toBeVisible();
    expect(screen.getByText("uv add topodbx")).toBeVisible();
    expect(fetch).toHaveBeenCalledWith(
      "https://raw.githubusercontent.com/polyshape/TopoDBX/main/README.rst",
    );
    vi.unstubAllGlobals();
  });
});
