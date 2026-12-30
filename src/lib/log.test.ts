import { log } from "./log";

describe("log", () => {
  it("writes one JSON line with errors expanded", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    log.error("boom", { error: new Error("nope"), route: "/x" });

    const line = JSON.parse(spy.mock.calls[0]![0] as string);
    expect(line).toMatchObject({
      level: "error",
      event: "boom",
      route: "/x",
      error: { name: "Error", message: "nope" },
    });
    spy.mockRestore();
  });
});
