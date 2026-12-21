// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import EditChannelHeaderModal from 'components/edit_channel_header_modal/edit_channel_header_modal';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

describe('components/EditChannelHeaderModal', () => {
    const channel = TestHelper.getChannelMock({
        header: 'existing header',
        display_name: 'Town Square',
    });

    const baseActions = {
        patchChannel: jest.fn(),
        setShowPreview: jest.fn(),
    };

    it('shows the channel name in the title', () => {
        renderWithContext(
            <EditChannelHeaderModal
                channel={channel}
                ctrlSend={false}
                showPreview={false}
                onExited={jest.fn()}
                actions={baseActions}
            />,
        );

        expect(screen.getByText('Edit Header for Town Square')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter the Channel Header')).toHaveValue('existing header');
    });

    it('uses the direct-message title', () => {
        renderWithContext(
            <EditChannelHeaderModal
                channel={{...channel, type: 'D'}}
                ctrlSend={false}
                showPreview={false}
                onExited={jest.fn()}
                actions={baseActions}
            />,
        );

        expect(screen.getByRole('heading', {name: 'Edit Header'})).toBeInTheDocument();
        expect(screen.queryByText('Edit Header for Town Square')).not.toBeInTheDocument();
    });

    it('saves a trimmed header', async () => {
        const patchChannel = jest.fn().mockResolvedValue({data: true});

        renderWithContext(
            <EditChannelHeaderModal
                channel={channel}
                ctrlSend={true}
                showPreview={false}
                onExited={jest.fn()}
                actions={{...baseActions, patchChannel}}
            />,
        );

        const textbox = screen.getByPlaceholderText('Enter the Channel Header');
        await userEvent.clear(textbox);
        await userEvent.type(textbox, '  peace and progress  ');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(patchChannel).toHaveBeenCalledWith(channel.id, {header: 'peace and progress'});
    });

    it('closes without saving when the header is unchanged', async () => {
        const patchChannel = jest.fn();
        const setShowPreview = jest.fn();

        renderWithContext(
            <EditChannelHeaderModal
                channel={channel}
                ctrlSend={false}
                showPreview={false}
                onExited={jest.fn()}
                actions={{patchChannel, setShowPreview}}
            />,
        );

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(patchChannel).not.toHaveBeenCalled();
        expect(setShowPreview).toHaveBeenCalledWith(false);
        expect(screen.getByRole('dialog').classList.contains('in')).toBe(false);
    });

    it('shows a server error and stays open', async () => {
        const patchChannel = jest.fn().mockResolvedValue({
            error: {message: 'header save failed'},
        });

        renderWithContext(
            <EditChannelHeaderModal
                channel={{...channel, header: ''}}
                ctrlSend={false}
                showPreview={false}
                onExited={jest.fn()}
                actions={{...baseActions, patchChannel}}
            />,
        );

        await userEvent.type(screen.getByPlaceholderText('Enter the Channel Header'), 'new header');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(screen.getByText('header save failed')).toBeInTheDocument();
        expect(screen.getByRole('dialog').classList.contains('in')).toBe(true);
    });

    it('does not save a header past the character limit', async () => {
        const patchChannel = jest.fn();

        renderWithContext(
            <EditChannelHeaderModal
                channel={{...channel, header: ''}}
                ctrlSend={false}
                showPreview={false}
                onExited={jest.fn()}
                actions={{...baseActions, patchChannel}}
            />,
        );

        const textbox = screen.getByPlaceholderText('Enter the Channel Header');
        await userEvent.click(textbox);
        await userEvent.paste('a'.repeat(1025));

        expect(screen.getByText('The text entered exceeds the character limit. The channel header is limited to 1024 characters.')).toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled();
        expect(patchChannel).not.toHaveBeenCalled();
    });

    it('submits on enter when ctrl+enter is off', async () => {
        const patchChannel = jest.fn().mockResolvedValue({data: true});

        renderWithContext(
            <EditChannelHeaderModal
                channel={{...channel, header: 'ready'}}
                ctrlSend={false}
                showPreview={false}
                onExited={jest.fn()}
                actions={{...baseActions, patchChannel}}
            />,
        );

        const textbox = screen.getByPlaceholderText('Enter the Channel Header');
        await userEvent.type(textbox, ' now');
        await userEvent.keyboard('{Enter}');

        expect(patchChannel).toHaveBeenCalledWith(channel.id, {header: 'ready now'});
    });
});
