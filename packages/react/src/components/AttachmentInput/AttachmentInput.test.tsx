import { render } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import type { ReactElement } from "react";

import { Field } from "@seed-design/react-field";
import { AttachmentInputRoot, AttachmentInputHiddenInput } from "./AttachmentInput";
import {
  AttachmentInputItem,
  AttachmentInputItemDurationBadge,
  AttachmentInputItemImage,
  AttachmentInputItemRemoveButton,
  AttachmentInputItemReorderHandle,
} from "./AttachmentInputItem";

const fileEntry = {
  id: "file-1",
  file: new File(["hello"], "example.txt", { type: "text/plain" }),
  status: "success" as const,
};

function setUp(jsx: ReactElement) {
  return render(jsx);
}

describe("AttachmentInput", () => {
  describe("reorder", () => {
    it("keeps the item a list item with the reorder handle and remove button as separate buttons", () => {
      const { getByRole } = setUp(
        <AttachmentInputRoot>
          <AttachmentInputItem fileEntry={fileEntry}>
            <AttachmentInputItemReorderHandle aria-label="example.txt 순서 변경" />
            <AttachmentInputItemRemoveButton aria-label="파일 제거" />
          </AttachmentInputItem>
        </AttachmentInputRoot>,
      );

      const item = getByRole("listitem");
      const handle = getByRole("button", { name: "example.txt 순서 변경" });
      const removeButton = getByRole("button", { name: "파일 제거" });

      expect(item).toHaveAttribute("data-reorderable");
      expect(item).toContainElement(handle);
      expect(handle).not.toContainElement(removeButton);
    });

    it("marks the item as reorderable only while a reorder handle is rendered", () => {
      const { getByRole } = setUp(
        <AttachmentInputRoot>
          <AttachmentInputItem fileEntry={fileEntry} />
        </AttachmentInputRoot>,
      );

      expect(getByRole("listitem")).not.toHaveAttribute("data-reorderable");
    });

    it("exposes the dragging state on the item", () => {
      const { getByRole, rerender } = setUp(
        <AttachmentInputRoot>
          <AttachmentInputItem fileEntry={fileEntry} dragging />
        </AttachmentInputRoot>,
      );

      expect(getByRole("listitem")).toHaveAttribute("data-dragging");

      rerender(
        <AttachmentInputRoot>
          <AttachmentInputItem fileEntry={fileEntry} dragging={false} />
        </AttachmentInputRoot>,
      );

      expect(getByRole("listitem")).not.toHaveAttribute("data-dragging");
    });
  });

  describe("AttachmentInputItemImage", () => {
    const imageEntry = {
      id: "photo-1",
      file: new File(["photo"], "photo.png", { type: "image/png" }),
      status: "success" as const,
    };

    it("renders the preview for an image-only accept", async () => {
      const { findByRole } = setUp(
        <AttachmentInputRoot accept="image/*">
          <AttachmentInputItem fileEntry={imageEntry}>
            <AttachmentInputItemImage />
          </AttachmentInputItem>
        </AttachmentInputRoot>,
      );

      expect(await findByRole("img", { name: "photo.png" })).toBeInTheDocument();
    });

    it("renders the preview for a mixed accept when the item is given type image", async () => {
      const { findByRole } = setUp(
        <AttachmentInputRoot accept="image/*,video/*">
          <AttachmentInputItem fileEntry={imageEntry} type="image">
            <AttachmentInputItemImage />
          </AttachmentInputItem>
        </AttachmentInputRoot>,
      );

      expect(await findByRole("img", { name: "photo.png" })).toBeInTheDocument();
    });

    it("skips the preview for a mixed accept without type image", () => {
      const { queryByRole } = setUp(
        <AttachmentInputRoot accept="image/*,video/*">
          <AttachmentInputItem fileEntry={imageEntry}>
            <AttachmentInputItemImage />
          </AttachmentInputItem>
        </AttachmentInputRoot>,
      );

      expect(queryByRole("img")).toBeNull();
    });
  });

  describe("AttachmentInputItemDurationBadge", () => {
    it("renders its children inside the label", () => {
      const { getByRole } = setUp(
        <AttachmentInputRoot>
          <AttachmentInputItem fileEntry={fileEntry} type="image">
            <AttachmentInputItemDurationBadge role="img" aria-label="재생시간 1시간 2분 5초">
              1:02:05
            </AttachmentInputItemDurationBadge>
          </AttachmentInputItem>
        </AttachmentInputRoot>,
      );

      const badge = getByRole("img", { name: "재생시간 1시간 2분 5초" });

      expect(badge.className).toBe(
        "seed-attachment-input-item__durationBadge seed-attachment-input-item__durationBadge--type_image",
      );

      expect(badge.innerHTML).toBe(
        '<span class="seed-attachment-input-item__durationBadgeLabel seed-attachment-input-item__durationBadgeLabel--type_image">1:02:05</span>',
      );
    });
  });

  describe("props merging", () => {
    describe("AttachmentInputHiddenInput", () => {
      it("should merge props from AttachmentInputRoot", () => {
        const { getByTestId } = setUp(
          <AttachmentInputRoot name="attachment">
            <AttachmentInputHiddenInput data-testid="hidden-input" />
          </AttachmentInputRoot>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("name")).toBe("attachment");
        expect(input.getAttribute("type")).toBe("file");
      });

      it("should merge props from Field context", () => {
        const { getByTestId } = setUp(
          <Field.Root required invalid disabled name="field-attachment">
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("name")).toBe("field-attachment");
        expect(input.getAttribute("aria-required")).toBe("true");
        expect(input.getAttribute("aria-invalid")).toBe("true");
        expect(input).toBeDisabled();
      });

      it("should prioritize direct props over context props", () => {
        const { getByTestId } = setUp(
          <Field.Root name="field-name">
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput name="direct-name" data-testid="hidden-input" />
            </AttachmentInputRoot>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("name")).toBe("direct-name");
      });

      it("should get id from Field context", () => {
        const { getByTestId } = setUp(
          <Field.Root>
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("id")).toBeTruthy();
        expect(input.getAttribute("id")).toContain("field:");
      });

      it("should have no id without Field context", () => {
        const { getByTestId } = setUp(
          <AttachmentInputRoot>
            <AttachmentInputHiddenInput data-testid="hidden-input" />
          </AttachmentInputRoot>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("id")).toBeNull();
      });

      it("should connect aria-describedby when Field has Description", () => {
        const { getByTestId } = setUp(
          <Field.Root>
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
            <Field.Description>Upload your files</Field.Description>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("aria-describedby")).toBeTruthy();
      });

      it("should connect aria-describedby when Field has ErrorMessage", () => {
        const { getByTestId } = setUp(
          <Field.Root invalid>
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
            <Field.ErrorMessage>File too large</Field.ErrorMessage>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("aria-describedby")).toBeTruthy();
      });
    });

    describe("Complex prop merging scenarios", () => {
      it("should handle nested Field and AttachmentInput contexts", () => {
        const { getByTestId } = setUp(
          <Field.Root required name="attachment" invalid>
            <Field.Label>Attachment</Field.Label>
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
            <Field.Description>Max 10MB</Field.Description>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("name")).toBe("attachment");
        expect(input.getAttribute("aria-required")).toBe("true");
        expect(input.getAttribute("aria-invalid")).toBe("true");
        expect(input.getAttribute("aria-describedby")).toBeTruthy();
      });

      it("should let Field disabled override AttachmentInput enabled", () => {
        const { getByTestId } = setUp(
          <Field.Root disabled>
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input).toBeDisabled();
      });

      it("should not put aria-readonly on the hidden input even when Field is read-only", () => {
        // aria-readonly is invalid on <input type="file"> per ARIA 1.2 — it's only valid on
        // textbox/spinbutton/checkbox/switch/slider/etc. Field spreads aria-readonly to every
        // child input, so AttachmentInputHiddenInput has to strip it.
        const { getByTestId } = setUp(
          <Field.Root readOnly>
            <AttachmentInputRoot>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
          </Field.Root>,
        );

        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(input.getAttribute("aria-readonly")).toBeNull();
        // hidden input itself stays enabled so the form value is preserved when read-only
        expect(input.disabled).toBe(false);
      });

      it("should inherit disabled/readOnly with OR and invalid/required with nullish coalescing", () => {
        const { getByTestId } = setUp(
          <Field.Root disabled readOnly invalid required>
            <AttachmentInputRoot
              data-testid="root"
              disabled={false}
              readOnly={false}
              invalid={false}
              required={false}
            >
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
          </Field.Root>,
        );

        const root = getByTestId("root");
        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(root).toHaveAttribute("data-disabled", "");
        expect(root).toHaveAttribute("data-readonly", "");
        expect(root).not.toHaveAttribute("data-invalid");
        expect(input).toBeDisabled();
        expect(input.getAttribute("aria-invalid")).toBeNull();
        expect(input.getAttribute("aria-required")).toBeNull();
      });

      it("should apply control-only states inside a default Field", () => {
        const { getByTestId } = setUp(
          <Field.Root>
            <AttachmentInputRoot data-testid="root" disabled readOnly invalid required>
              <AttachmentInputHiddenInput data-testid="hidden-input" />
            </AttachmentInputRoot>
          </Field.Root>,
        );

        const root = getByTestId("root");
        const input = getByTestId("hidden-input") as HTMLInputElement;
        expect(root).toHaveAttribute("data-disabled", "");
        expect(root).toHaveAttribute("data-readonly", "");
        expect(root).toHaveAttribute("data-invalid", "");
        expect(input).toBeDisabled();
        expect(input.getAttribute("aria-invalid")).toBe("true");
        expect(input.getAttribute("aria-required")).toBe("true");
      });
    });
  });
});
