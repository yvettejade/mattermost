// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {act, renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import EditChannelHeaderModal, {HEADER_MAX_LENGTH} from './edit_channel_header_modal';

describe('components/EditChannelHeaderModal', () => {
    const channel = TestHelper.getChannelMock({
        id: 'channel_id',
        display_name: 'Town Square',
        type: 'O',
        header: 'Current header',
    });

    const limitError = `The text entered exceeds the character limit. The channel header is limited to ${HEADER_MAX_LENGTH} characters.`;

    let patchChannel: jest.Mock;
    let onExited: jest.Mock;

    function renderModal(overrides: Partial<React.ComponentProps<typeof EditChannelHeaderModal>> = {}) {
        return renderWithContext(
            <EditChannelHeaderModal
                channel={channel}
                onExited={onExited}
                actions={{patchChannel}}
                {...overrides}
            />,
        );
    }

    async function pasteHeader(value: string) {
        const textbox = screen.getByTestId('edit_channel_header_textbox');
        await userEvent.clear(textbox);
        await userEvent.click(textbox);
        await userEvent.paste(value);
    }

    beforeEach(() => {
        patchChannel = jest.fn().mockResolvedValue({data: {}});
        onExited = jest.fn();
    });

    test('prefills the textbox with the current header', () => {
        renderModal();

        expect(screen.getByText('Edit Header for Town Square')).toBeInTheDocument();
        expect(screen.getByTestId('edit_channel_header_textbox')).toHaveValue('Current header');
    });

    test('uses the generic title for direct messages', () => {
        renderModal({channel: TestHelper.getChannelMock({id: 'dm_id', type: 'D', header: ''})});

        expect(screen.getByText('Edit Header')).toBeInTheDocument();
        expect(screen.getByTestId('edit_channel_header_textbox')).toHaveValue('');
    });

    test('saves the trimmed header with patchChannel and closes the dialog', async () => {
        renderModal();

        const textbox = screen.getByTestId('edit_channel_header_textbox');
        await userEvent.clear(textbox);
        await userEvent.type(textbox, '  New header  ');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        await waitFor(() => {
            expect(patchChannel).toHaveBeenCalledTimes(1);
        });
        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'New header'});

        await waitFor(() => {
            expect(screen.queryByText('Edit Header for Town Square')).not.toBeInTheDocument();
        });
    });

    test('clears the header when the textbox is emptied', async () => {
        renderModal();

        await userEvent.clear(screen.getByTestId('edit_channel_header_textbox'));
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        await waitFor(() => {
            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: ''});
        });
    });

    test('does not save a header longer than the limit and shows the limit error', async () => {
        renderModal();

        await pasteHeader('a'.repeat(HEADER_MAX_LENGTH + 1));

        expect(await screen.findByText(limitError)).toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));
        expect(patchChannel).not.toHaveBeenCalled();
    });

    test('accepts a header of exactly the maximum length', async () => {
        renderModal();

        await pasteHeader('a'.repeat(HEADER_MAX_LENGTH));

        expect(screen.queryByText(limitError)).not.toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        await waitFor(() => {
            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'a'.repeat(HEADER_MAX_LENGTH)});
        });
    });

    test('stays open and shows the error when the server rejects the save', async () => {
        patchChannel.mockResolvedValue({error: {message: 'Server rejected the header'}});
        renderModal();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(await screen.findByText('Server rejected the header')).toBeInTheDocument();
        expect(screen.getByText('Edit Header for Town Square')).toBeInTheDocument();
        expect(screen.getByTestId('edit_channel_header_textbox')).toHaveValue('Current header');
        expect(onExited).not.toHaveBeenCalled();
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
    });

    test('closes without saving when Cancel is clicked', async () => {
        renderModal();

        await userEvent.click(screen.getByRole('button', {name: 'Cancel'}));

        await waitFor(() => {
            expect(screen.queryByText('Edit Header for Town Square')).not.toBeInTheDocument();
        });
        expect(patchChannel).not.toHaveBeenCalled();
    });

    test('toggles the preview through the redux state', async () => {
        const {store} = renderModal();

        expect(store.getState().views.textbox.shouldShowPreviewOnEditChannelHeaderModal).toBe(false);

        await act(async () => {
            await userEvent.click(screen.getByRole('button', {name: 'preview'}));
        });

        expect(store.getState().views.textbox.shouldShowPreviewOnEditChannelHeaderModal).toBe(true);
    });
});
