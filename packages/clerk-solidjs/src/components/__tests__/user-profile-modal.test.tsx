import type { CustomPage, LoadedClerk } from '@clerk/shared/types';
import type { JSX } from '@solidjs/web';
import { createSignal, flush, Show } from 'solid-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UserProfileModal } from '..';
import { render } from '../../__tests__/helpers/dom';
import { ClerkInstanceContextProvider } from '../../contexts/clerk-instance';
import { ClerkLoadStateContext } from '../../contexts/clerk-status';
import type { ClerkJSInternals } from '../../types';

const createFakeClerk = () =>
  ({
    loaded: true,
    mountUserButton: vi.fn(),
    unmountUserButton: vi.fn(),
    mountUserProfile: vi.fn(),
    unmountUserProfile: vi.fn(),
    mountOrganizationSwitcher: vi.fn(),
    unmountOrganizationSwitcher: vi.fn(),
    openUserProfile: vi.fn(),
    closeUserProfile: vi.fn(),
    __internal_updateProps: vi.fn()
  }) satisfies Partial<LoadedClerk & ClerkJSInternals>;

type FakeClerk = ReturnType<typeof createFakeClerk>;

const renderWithClerk = (clerk: FakeClerk, ui: () => JSX.Element) =>
  render(() => (
    <ClerkInstanceContextProvider clerk={() => clerk as any}>
      <ClerkLoadStateContext
        value={{ status: () => 'ready', loaded: () => true }}
      >
        {ui()}
      </ClerkLoadStateContext>
    </ClerkInstanceContextProvider>
  ));

/** Props from the latest mount or updateProps call. */
const Icon = (props: { name: string }) => (
  <svg data-testid={`icon-${props.name}`} />
);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('<UserProfileModal />', () => {
  it('opens the profile modal on a custom page and closes it on unmount', () => {
    const clerk = createFakeClerk();
    const [open, setOpen] = createSignal(true);

    renderWithClerk(clerk, () => (
      <Show when={open()}>
        <UserProfileModal __experimental_startPath="/notifications">
          <UserProfileModal.Page
            label="Notifications"
            url="notifications"
            labelIcon={<Icon name="bell" />}
          >
            <p data-testid="modal-page">Notification settings</p>
          </UserProfileModal.Page>
        </UserProfileModal>
      </Show>
    ));

    expect(clerk.openUserProfile).toHaveBeenCalledOnce();
    const props = clerk.openUserProfile.mock.calls[0]![0];
    expect(props.__experimental_startPath).toBe('/notifications');
    expect(props).not.toHaveProperty('children');
    const [page] = props.customPages as CustomPage[];
    expect(page!.label).toBe('Notifications');

    const node = document.createElement('div');
    document.body.appendChild(node);
    page!.mount!(node as HTMLDivElement);
    flush();
    expect(node.querySelector('[data-testid="modal-page"]')).not.toBeNull();

    setOpen(false);
    flush();
    expect(clerk.closeUserProfile).toHaveBeenCalledOnce();
    node.remove();
  });

  it('sends page changes to the open modal without moving the user', () => {
    const clerk = createFakeClerk();
    const [label, setLabel] = createSignal('Notifications');

    renderWithClerk(clerk, () => (
      <UserProfileModal __experimental_startPath="/notifications">
        <UserProfileModal.Page
          label={label()}
          url="notifications"
          labelIcon={<Icon name="bell" />}
        >
          <p data-testid="live-page">Notification settings</p>
        </UserProfileModal.Page>
      </UserProfileModal>
    ));

    // Clerk shows the sidebar icon while the modal is open.
    const [opened] = clerk.openUserProfile.mock.calls[0]![0]
      .customPages as CustomPage[];
    const iconNode = document.createElement('div');
    document.body.appendChild(iconNode);
    opened!.mountIcon!(iconNode as HTMLDivElement);
    flush();

    setLabel('Alerts');
    flush();
    expect(clerk.openUserProfile).toHaveBeenCalledTimes(2);
    const update = clerk.openUserProfile.mock.calls[1]![0];
    expect(update).not.toHaveProperty('__experimental_startPath');
    const [renamed] = update.customPages as CustomPage[];
    expect(renamed!.label).toBe('Alerts');

    const pageNode = document.createElement('div');
    document.body.appendChild(pageNode);
    renamed!.mount!(pageNode as HTMLDivElement);
    flush();
    expect(pageNode.querySelector('[data-testid="live-page"]')).not.toBeNull();
    iconNode.remove();
    pageNode.remove();
  });

  it('does not reopen a closed modal when its pages change', () => {
    const clerk = createFakeClerk();
    const [label, setLabel] = createSignal('Notifications');

    renderWithClerk(clerk, () => (
      <UserProfileModal>
        <UserProfileModal.Page
          label={label()}
          url="notifications"
          labelIcon={<Icon name="bell" />}
        >
          <p>Notification settings</p>
        </UserProfileModal.Page>
      </UserProfileModal>
    ));

    // No icon is mounted: the user closed the modal (or Clerk has not shown it).
    setLabel('Alerts');
    flush();
    expect(clerk.openUserProfile).toHaveBeenCalledOnce();
  });

  it('drops a conditional page from the open modal without touching its stale scope', () => {
    const clerk = createFakeClerk();
    const [selected, setSelected] = createSignal<{ text: string }>();
    setSelected({ text: 'Selected body' });

    renderWithClerk(clerk, () => (
      <UserProfileModal>
        <Show when={selected()}>
          {(item) => (
            <UserProfileModal.Page
              label="Selected"
              url="selected"
              labelIcon={<Icon name="sel" />}
            >
              <p data-testid="selected-body">{item().text}</p>
            </UserProfileModal.Page>
          )}
        </Show>
      </UserProfileModal>
    ));

    const [page] = clerk.openUserProfile.mock.calls[0]![0]
      .customPages as CustomPage[];
    const iconNode = document.createElement('div');
    const pageNode = document.createElement('div');
    document.body.append(iconNode, pageNode);
    page!.mountIcon!(iconNode as HTMLDivElement);
    flush();
    page!.mount!(pageNode as HTMLDivElement);
    flush();
    expect(pageNode.textContent).toBe('Selected body');

    expect(() => flush(() => setSelected(undefined))).not.toThrow();
    expect(pageNode.querySelector('[data-testid="selected-body"]')).toBeNull();
    expect(clerk.openUserProfile.mock.calls[1]![0].customPages).toEqual([]);
    iconNode.remove();
    pageNode.remove();
  });

  it('sends a first custom page to an open modal that had none', () => {
    const clerk = createFakeClerk();
    const [show, setShow] = createSignal(false);
    // Clerk's open profile modal, with no custom page icons mounted yet.
    const clerkModal = document.createElement('div');
    clerkModal.className = 'cl-modalContent';
    clerkModal.innerHTML = '<div class="cl-userProfile-root"></div>';
    document.body.appendChild(clerkModal);

    renderWithClerk(clerk, () => (
      <UserProfileModal>
        <Show when={show()}>
          <UserProfileModal.Page
            label="Added"
            url="added"
            labelIcon={<Icon name="added" />}
          >
            <p>Added</p>
          </UserProfileModal.Page>
        </Show>
      </UserProfileModal>
    ));

    setShow(true);
    flush();
    expect(clerk.openUserProfile).toHaveBeenCalledTimes(2);
    expect(
      (clerk.openUserProfile.mock.calls[1]![0].customPages as CustomPage[]).map(
        (page) => page.label
      )
    ).toEqual(['Added']);
    clerkModal.remove();
  });
});
