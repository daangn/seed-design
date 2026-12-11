import type {
  PopoverOpenChangeReason,
  PopoverPrimitiveOptions,
  PopoverSlotState,
  PresenceState,
} from "@seed-design/headless-core";
import { defineScenarios } from "./index";

/** 닫은 뒤 모든 플랫폼이 콘텐츠를 unmount하기까지의 시간(ms)입니다. */
export const POPOVER_EXIT_MS = 200;

export const popoverScenarios = defineScenarios<
  Pick<PopoverPrimitiveOptions, "open" | "defaultOpen" | "onOpenChange" | "closeOnInteractOutside">,
  {
    trigger: Pick<PopoverSlotState, "open">;
    content: Pick<PopoverSlotState, "open"> & Pick<PresenceState, "mounted">;
  },
  Extract<PopoverOpenChangeReason, "closeButton" | "escapeKeyDown" | "interactOutside">
>("popover", {
  // Lynx `onOpenChange` receives only the open state, so the reason is not compared.
  callbacks: { onOpenChange: (open: boolean) => [open] },
  scenarios: [
    {
      name: "toggles uncontrolled state with the trigger",
      steps: [
        { expect: { slots: { trigger: { open: false }, content: { mounted: false } } } },
        { press: "trigger" },
        {
          expect: {
            calls: [["onOpenChange", true]],
            slots: { trigger: { open: true }, content: { open: true, mounted: true } },
          },
        },
        { press: "trigger" },
        { expect: { calls: [["onOpenChange", false]], slots: { trigger: { open: false } } } },
      ],
    },
    {
      name: "starts from defaultOpen",
      props: { defaultOpen: true },
      steps: [
        {
          expect: {
            calls: [],
            slots: { trigger: { open: true }, content: { open: true, mounted: true } },
          },
        },
      ],
    },
    {
      name: "reports a controlled trigger press without changing the open state",
      props: { open: true },
      steps: [
        { press: "trigger" },
        { expect: { calls: [["onOpenChange", false]], slots: { trigger: { open: true } } } },
        { setProps: { open: false } },
        { expect: { calls: [], slots: { trigger: { open: false } } } },
      ],
    },
    {
      name: "closes with the close button",
      props: { defaultOpen: true },
      steps: [
        { dismiss: "closeButton" },
        { expect: { calls: [["onOpenChange", false]], slots: { trigger: { open: false } } } },
      ],
    },
    {
      name: "closes on an outside press",
      props: { defaultOpen: true },
      steps: [
        { dismiss: "interactOutside" },
        { expect: { calls: [["onOpenChange", false]], slots: { trigger: { open: false } } } },
      ],
    },
    {
      name: "ignores an outside press while closeOnInteractOutside is false",
      props: { defaultOpen: true, closeOnInteractOutside: false },
      steps: [
        { dismiss: "interactOutside" },
        { expect: { calls: [], slots: { trigger: { open: true }, content: { open: true } } } },
        { dismiss: "closeButton" },
        { expect: { calls: [["onOpenChange", false]], slots: { trigger: { open: false } } } },
      ],
    },
    {
      name: "closes on Escape while closeOnInteractOutside is false",
      props: { defaultOpen: true, closeOnInteractOutside: false },
      skip: { lynx: "Lynx has no Escape key" },
      steps: [
        { dismiss: "escapeKeyDown" },
        { expect: { calls: [["onOpenChange", false]], slots: { trigger: { open: false } } } },
      ],
    },
    {
      name: "unmounts the content once the exit ends",
      props: { defaultOpen: true },
      steps: [
        { press: "trigger" },
        { advance: POPOVER_EXIT_MS },
        {
          expect: {
            calls: [["onOpenChange", false]],
            slots: { content: { open: false, mounted: false } },
          },
        },
      ],
    },
    {
      name: "keeps the content mounted until the exit ends",
      props: { defaultOpen: true },
      skip: {
        react:
          "Presence reads animation-name, and happy-dom runs no exit animation, so React unmounts at once",
      },
      steps: [
        { press: "trigger" },
        { expect: { slots: { content: { open: false, mounted: true } } } },
      ],
    },
  ],
});
