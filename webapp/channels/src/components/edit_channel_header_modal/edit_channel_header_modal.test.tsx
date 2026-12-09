// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';

import {renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import EditChannelHeaderModal from './edit_channel_header_modal';

describe('components/EditChannelHeaderModal', () => {
    const channel = TestHelper.getChannelMock({
        id: 'channel_id',
        type: 'O',
        display_name: 'Town Square',
        header: 'existing header',
    });

    function renderModal(overrides: {channel?: Channel; ctrlSend?: boolean; patchChannel?: jest.Mock; onExited?: jest.Mock} = {}) {
        const patchChannel = overrides.patchChannel ?? jest.fn().mockResolvedValue({data: {}});
        const onExited = overrides.onExited ?? jest.fn();
        renderWithContext(
            <EditChannelHeaderModal
                channel={overrides.channel ?? channel}
                ctrlSend={overrides.ctrlSend ?? false}
                onExited={onExited}
                actions={{patchChannel}}
            />,
        );
        return {patchChannel, onExited};
    }

    test('should seed the textarea from the channel header and show the channel title', () => {
        renderModal();

        expect(screen.getByRole('textbox')).toHaveValue('existing header');
        expect(screen.getByRole('heading', {name: 'Edit Header for Town Square'})).toBeInTheDocument();
    });

    test('should show the short title for DM and GM channels', () => {
        renderModal({channel: {...channel, type: 'D'}});

        expect(screen.getByRole('heading', {name: 'Edit Header'})).toBeInTheDocument();
    });

    test('should save the trimmed header and close on success', async () => {
        const {patchChannel, onExited} = renderModal();

        const textbox = screen.getByRole('textbox');
        await userEvent.clear(textbox);
        await userEvent.type(textbox, '  new header  ');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(patchChannel).toHaveBeenCalledTimes(1);
        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'new header'});
        await waitFor(() => expect(onExited).toHaveBeenCalled());
    });

    test('should save with Enter when ctrlSend is disabled', async () => {
        const {patchChannel} = renderModal({ctrlSend: false});

        await userEvent.type(screen.getByRole('textbox'), '{Enter}');

        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'existing header'});
    });

    test('should only save with Ctrl+Enter when ctrlSend is enabled', async () => {
        const {patchChannel} = renderModal({ctrlSend: true});

        const textbox = screen.getByRole('textbox');
        await userEvent.type(textbox, '{Enter}');
        expect(patchChannel).not.toHaveBeenCalled();

        await userEvent.type(textbox, '{Control>}{Enter}{/Control}');
        expect(patchChannel).toHaveBeenCalledTimes(1);
    });

    test('should close without saving on cancel', async () => {
        const {patchChannel, onExited} = renderModal();

        await userEvent.click(screen.getByRole('button', {name: 'Cancel'}));

        expect(patchChannel).not.toHaveBeenCalled();
        await waitFor(() => expect(onExited).toHaveBeenCalled());
    });

    test('should show the length error and block saving when the header is over 1024 characters', async () => {
        const {patchChannel} = renderModal({channel: {...channel, header: 'a'.repeat(1025)}});

        expect(screen.getByText('The text entered exceeds the character limit. The channel header is limited to 1024 characters.')).toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));
        await userEvent.type(screen.getByRole('textbox'), '{Enter}');

        expect(patchChannel).not.toHaveBeenCalled();
    });

    test('should allow saving a header of exactly 1024 characters', async () => {
        const {patchChannel} = renderModal({channel: {...channel, header: 'a'.repeat(1024)}});

        expect(screen.queryByText(/exceeds the character limit/)).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'a'.repeat(1024)});
    });

    test('should show the server error inline and stay open on failure', async () => {
        const patchChannel = jest.fn().mockResolvedValue({error: {message: 'Server exploded'}});
        const {onExited} = renderModal({patchChannel});

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(await screen.findByText('Server exploded')).toBeInTheDocument();
        expect(onExited).not.toHaveBeenCalled();
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
    });
});
