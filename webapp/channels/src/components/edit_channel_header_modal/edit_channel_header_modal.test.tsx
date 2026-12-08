// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {DeepPartial} from '@mattermost/types/utilities';

import {patchChannel} from 'mattermost-redux/actions/channels';

import {fireEvent, renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import type {GlobalState} from 'types/store';

import EditChannelHeaderModal, {CHANNEL_HEADER_MAX_LENGTH} from './edit_channel_header_modal';

jest.mock('mattermost-redux/actions/channels', () => ({
    ...jest.requireActual('mattermost-redux/actions/channels'),
    patchChannel: jest.fn(),
}));

describe('components/EditChannelHeaderModal', () => {
    const channel = TestHelper.getChannelMock({
        id: 'channel_id',
        display_name: 'Town Square',
        type: 'O',
        header: 'Original header',
    });

    const currentUser = TestHelper.getUserMock({id: 'current_user_id'});

    const initialState: DeepPartial<GlobalState> = {
        entities: {
            channels: {
                currentChannelId: channel.id,
                channels: {
                    [channel.id]: channel,
                },
            },
            users: {
                currentUserId: currentUser.id,
                profiles: {
                    [currentUser.id]: currentUser,
                },
            },
        },
    };

    const mockPatchChannel = jest.mocked(patchChannel);

    function mockPatchResult(result: {data?: unknown; error?: unknown}) {
        return (() => Promise.resolve(result)) as unknown as ReturnType<typeof patchChannel>;
    }

    function renderModal(props: Partial<React.ComponentProps<typeof EditChannelHeaderModal>> = {}) {
        const onExited = jest.fn();
        const result = renderWithContext(
            <EditChannelHeaderModal
                channel={channel}
                onExited={onExited}
                {...props}
            />,
            initialState,
        );
        return {...result, onExited};
    }

    function getTextbox() {
        return screen.getByRole('textbox');
    }

    beforeEach(() => {
        mockPatchChannel.mockReset();
        mockPatchChannel.mockReturnValue(mockPatchResult({data: channel}));
    });

    test('should render the title, description and the current header', () => {
        renderModal();

        expect(screen.getByRole('heading', {name: 'Edit Header for Town Square'})).toBeVisible();
        expect(screen.getByText('Edit the text appearing next to the channel name in the header.')).toBeInTheDocument();
        expect(getTextbox()).toHaveValue('Original header');
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
        expect(screen.getByRole('button', {name: 'Cancel'})).toBeEnabled();
    });

    test('should use the DM title for direct and group messages', () => {
        renderModal({channel: {...channel, type: 'D'}});

        expect(screen.getByRole('heading', {name: 'Edit Header'})).toBeVisible();
    });

    test('should save the new header with patchChannel and close the modal', async () => {
        const {onExited} = renderModal();

        await userEvent.clear(getTextbox());
        await userEvent.type(getTextbox(), 'New header');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(mockPatchChannel).toHaveBeenCalledTimes(1);
        expect(mockPatchChannel).toHaveBeenCalledWith(channel.id, {header: 'New header'});
        await waitFor(() => expect(onExited).toHaveBeenCalled());
    });

    test('should save when Enter is pressed in the textbox', async () => {
        renderModal();

        await userEvent.type(getTextbox(), '!{enter}');

        expect(mockPatchChannel).toHaveBeenCalledWith(channel.id, {header: 'Original header!'});
    });

    test('should allow clearing the header', async () => {
        renderModal();

        await userEvent.clear(getTextbox());
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(mockPatchChannel).toHaveBeenCalledWith(channel.id, {header: ''});
    });

    test('should close without saving when the header is unchanged', async () => {
        const {onExited} = renderModal();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(mockPatchChannel).not.toHaveBeenCalled();
        await waitFor(() => expect(onExited).toHaveBeenCalled());
    });

    test('should show server errors inline and keep the modal open', async () => {
        mockPatchChannel.mockReturnValue(mockPatchResult({error: {message: 'Server says no'}}));
        const {onExited} = renderModal();

        await userEvent.type(getTextbox(), ' updated');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(await screen.findByText('Server says no')).toBeVisible();
        expect(getTextbox()).toHaveValue('Original header updated');
        expect(screen.getByRole('heading', {name: 'Edit Header for Town Square'})).toBeVisible();
        expect(onExited).not.toHaveBeenCalled();

        await userEvent.type(getTextbox(), '!');
        expect(screen.queryByText('Server says no')).not.toBeInTheDocument();
    });

    test('should enforce the 1024 character limit', async () => {
        renderModal({channel: {...channel, header: 'a'.repeat(CHANNEL_HEADER_MAX_LENGTH)}});

        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
        expect(screen.queryByText(/exceeds the character limit/)).not.toBeInTheDocument();

        await userEvent.type(getTextbox(), 'b');

        expect(screen.getByText('The text entered exceeds the character limit. The channel header is limited to 1024 characters.')).toBeVisible();
        expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled();

        fireEvent.click(screen.getByRole('button', {name: 'Save'}));
        expect(mockPatchChannel).not.toHaveBeenCalled();

        await userEvent.type(getTextbox(), '{backspace}');

        expect(screen.queryByText(/exceeds the character limit/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
    });

    test('should toggle the header preview', async () => {
        const {store} = renderModal();

        expect(store.getState().views.textbox.shouldShowPreviewOnEditChannelHeaderModal).toBe(false);

        await userEvent.click(screen.getByRole('button', {name: 'preview'}));
        expect(store.getState().views.textbox.shouldShowPreviewOnEditChannelHeaderModal).toBe(true);

        await userEvent.click(screen.getByRole('button', {name: 'preview'}));
        expect(store.getState().views.textbox.shouldShowPreviewOnEditChannelHeaderModal).toBe(false);
    });

    test('should close without saving when Cancel is clicked', async () => {
        const {onExited} = renderModal();

        await userEvent.type(getTextbox(), ' updated');
        await userEvent.click(screen.getByRole('button', {name: 'Cancel'}));

        expect(mockPatchChannel).not.toHaveBeenCalled();
        await waitFor(() => expect(onExited).toHaveBeenCalled());
    });
});
