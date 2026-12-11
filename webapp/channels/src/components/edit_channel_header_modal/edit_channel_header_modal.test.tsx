// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import EditChannelHeaderModal, {HEADER_MAX_LENGTH} from './edit_channel_header_modal';

describe('components/EditChannelHeaderModal', () => {
    const channel = TestHelper.getChannelMock({
        id: 'channel_id',
        type: 'O',
        display_name: 'Town Square',
        header: 'existing header',
    });

    const getProps = (overrides: Partial<React.ComponentProps<typeof EditChannelHeaderModal>> = {}) => ({
        channel,
        ctrlSend: false,
        onExited: jest.fn(),
        actions: {patchChannel: jest.fn().mockResolvedValue({data: true})},
        ...overrides,
    });

    const isModalHiding = () => !screen.getByRole('dialog').classList.contains('in');

    it('pre-fills the textarea with the current header and shows the channel title', () => {
        renderWithContext(<EditChannelHeaderModal {...getProps()}/>);

        expect(screen.getByRole('textbox')).toHaveValue('existing header');
        expect(screen.getByRole('heading', {name: 'Edit Header for Town Square'})).toBeInTheDocument();
    });

    it('uses the short title for direct messages', () => {
        renderWithContext(
            <EditChannelHeaderModal
                {...getProps({channel: {...channel, type: 'D', display_name: 'someone'}})}
            />,
        );

        expect(screen.getByRole('heading', {name: 'Edit Header'})).toBeInTheDocument();
    });

    it('uses the short title for group messages', () => {
        renderWithContext(
            <EditChannelHeaderModal
                {...getProps({channel: {...channel, type: 'G', display_name: 'a, b, c'}})}
            />,
        );

        expect(screen.getByRole('heading', {name: 'Edit Header'})).toBeInTheDocument();
    });

    it('saves the trimmed header with patchChannel and closes on success', async () => {
        const props = getProps();
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        const textarea = screen.getByRole('textbox');
        await userEvent.clear(textarea);
        await userEvent.type(textarea, '   new header   ');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(props.actions.patchChannel).toHaveBeenCalledTimes(1);
        expect(props.actions.patchChannel).toHaveBeenCalledWith('channel_id', {header: 'new header'});
        await waitFor(() => expect(isModalHiding()).toBe(true));
    });

    it('shows the server error inline and stays open on failure', async () => {
        const props = getProps({
            actions: {patchChannel: jest.fn().mockResolvedValue({error: {id: 'api.error', message: 'server exploded'}})},
        });
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(props.actions.patchChannel).toHaveBeenCalledWith('channel_id', {header: 'existing header'});
        expect(await screen.findByText('server exploded')).toBeInTheDocument();
        expect(isModalHiding()).toBe(false);
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
    });

    it('closes without saving on cancel', async () => {
        const props = getProps();
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        await userEvent.click(screen.getByRole('button', {name: 'Cancel'}));

        expect(props.actions.patchChannel).not.toHaveBeenCalled();
        await waitFor(() => expect(isModalHiding()).toBe(true));
    });

    it('shows the length error and disables Save when the header is over the limit', async () => {
        const props = getProps();
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        const textarea = screen.getByRole('textbox');
        await userEvent.clear(textarea);
        await userEvent.click(textarea);
        await userEvent.paste('a'.repeat(HEADER_MAX_LENGTH + 1));

        expect(screen.getByText(`The text entered exceeds the character limit. The channel header is limited to ${HEADER_MAX_LENGTH} characters.`)).toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));
        expect(props.actions.patchChannel).not.toHaveBeenCalled();
    });

    it('allows a header of exactly the maximum length', async () => {
        const props = getProps();
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        const textarea = screen.getByRole('textbox');
        await userEvent.clear(textarea);
        await userEvent.click(textarea);
        await userEvent.paste('a'.repeat(HEADER_MAX_LENGTH));

        expect(screen.queryByText(/exceeds the character limit/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));
        expect(props.actions.patchChannel).toHaveBeenCalledWith('channel_id', {header: 'a'.repeat(HEADER_MAX_LENGTH)});
    });

    it('does not count surrounding whitespace toward the limit', async () => {
        const props = getProps();
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        const textarea = screen.getByRole('textbox');
        await userEvent.clear(textarea);
        await userEvent.click(textarea);
        await userEvent.paste(' '.repeat(10) + 'a'.repeat(HEADER_MAX_LENGTH));

        expect(screen.queryByText(/exceeds the character limit/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
    });

    it('submits on Enter when send_on_ctrl_enter is off', async () => {
        const props = getProps({ctrlSend: false});
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        await userEvent.click(screen.getByRole('textbox'));
        await userEvent.keyboard('{Enter}');

        expect(props.actions.patchChannel).toHaveBeenCalledWith('channel_id', {header: 'existing header'});
    });

    it('does not submit on Shift+Enter when send_on_ctrl_enter is off', async () => {
        const props = getProps({ctrlSend: false});
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        await userEvent.click(screen.getByRole('textbox'));
        await userEvent.keyboard('{Shift>}{Enter}{/Shift}');

        expect(props.actions.patchChannel).not.toHaveBeenCalled();
    });

    it('submits on Ctrl+Enter when send_on_ctrl_enter is on', async () => {
        const props = getProps({ctrlSend: true});
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        await userEvent.click(screen.getByRole('textbox'));
        await userEvent.keyboard('{Control>}{Enter}{/Control}');

        expect(props.actions.patchChannel).toHaveBeenCalledWith('channel_id', {header: 'existing header'});
    });

    it('does not submit on plain Enter when send_on_ctrl_enter is on', async () => {
        const props = getProps({ctrlSend: true});
        renderWithContext(<EditChannelHeaderModal {...props}/>);

        await userEvent.click(screen.getByRole('textbox'));
        await userEvent.keyboard('{Enter}');

        expect(props.actions.patchChannel).not.toHaveBeenCalled();
    });
});
