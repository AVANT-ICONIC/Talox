import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AutoDialogHandler } from "../../src/core/AutoDialogHandler";
import { EventBus } from "../../src/core/controller/EventBus";
import type { TaloxEventMap } from "../../src/types/events";

function createMockDialog(type: string, message: string): {
	type: () => string;
	message: () => string;
	accept: ReturnType<typeof vi.fn>;
	dismiss: ReturnType<typeof vi.fn>;
} {
	return {
		type: vi.fn().mockReturnValue(type),
		message: vi.fn().mockReturnValue(message),
		accept: vi.fn().mockResolvedValue(undefined),
		dismiss: vi.fn().mockResolvedValue(undefined),
	};
}

class MockPage extends EventEmitter {
	override on(eventName: string | symbol, listener: (...args: any[]) => void): this {
		return super.on(eventName, listener);
	}

	override off(eventName: string | symbol, listener: (...args: any[]) => void): this {
		return super.off(eventName, listener);
	}
}

describe("AutoDialogHandler page lifecycle", () => {
	let handler: AutoDialogHandler;
	let events: EventBus<TaloxEventMap>;

	beforeEach(() => {
		events = new EventBus<TaloxEventMap>();
		handler = new AutoDialogHandler(events, 0);
	});

	it("releases dialog and close listeners when a page closes", async () => {
		const page = new MockPage();
		handler.install(page as any);

		expect(page.listenerCount("dialog")).toBe(1);
		expect(page.listenerCount("close")).toBe(1);

		page.emit("close");
		await Promise.resolve();

		expect(page.listenerCount("dialog")).toBe(0);
		expect(page.listenerCount("close")).toBe(0);

		const dialog = createMockDialog("alert", "after close");
		page.emit("dialog", dialog);
		await Promise.resolve();

		expect(dialog.accept).not.toHaveBeenCalled();
		expect(handler.handledCount).toBe(0);
	});

	it("keeps sibling pages active after one page closes", async () => {
		const closedPage = new MockPage();
		const survivingPage = new MockPage();
		handler.install(closedPage as any);
		handler.install(survivingPage as any);

		closedPage.emit("close");
		await Promise.resolve();

		const dialog = createMockDialog("alert", "sibling still alive");
		survivingPage.emit("dialog", dialog);
		await Promise.resolve();

		expect(dialog.accept).toHaveBeenCalledTimes(1);
		expect(handler.handledCount).toBe(1);
		expect(handler.records[0]).toMatchObject({
			type: "alert",
			message: "sibling still alive",
			action: "accepted",
		});
		expect(survivingPage.listenerCount("dialog")).toBe(1);
		expect(survivingPage.listenerCount("close")).toBe(1);
	});

	it("dispose detaches dialog and close listeners and is idempotent", () => {
		const page = new MockPage();
		handler.install(page as any);

		handler.dispose();
		expect(page.listenerCount("dialog")).toBe(0);
		expect(page.listenerCount("close")).toBe(0);

		expect(() => handler.dispose()).not.toThrow();
		expect(page.listenerCount("dialog")).toBe(0);
		expect(page.listenerCount("close")).toBe(0);
	});

	it("repeated install does not duplicate listeners", async () => {
		const page = new MockPage();
		handler.install(page as any);
		handler.install(page as any);

		expect(page.listenerCount("dialog")).toBe(1);
		expect(page.listenerCount("close")).toBe(1);

		const dialog = createMockDialog("alert", "once");
		page.emit("dialog", dialog);
		await Promise.resolve();

		expect(dialog.accept).toHaveBeenCalledTimes(1);
		expect(handler.handledCount).toBe(1);
	});
});
