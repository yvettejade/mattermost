// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {fireEvent, renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import EditChannelHeaderModal, {CHANNEL_HEADER_MAX_LENGTH} from './edit_channel_header_modal';

describe('components/EditChannelHeaderModal', () => {
    const channel = TestHelper.getChannelMock({
        id: 'channel_id',
        type: 'O',
        display_name: 'Town Square',
        header: 'existing header',
    });

    function renderModal(props: Partial<React.ComponentProps<typeof EditChannelHeaderModal>> = {}) {
        const onExited = jest.fn();
        const patchChannel = jest.fn().mockResolvedValue({data: true});
        renderWithContext(
            <EditChannelHeaderModal
                channel={channel}
                ctrlSend={false}
                onExited={onExited}
                actions={{patchChannel}}
                {...props}
            />,
        );
        return {onExited, patchChannel};
    }

    function isModalHiding() {
        return !screen.getByRole('dialog').classList.contains('in');
    }

    it('prefills the textarea with the current header and shows the channel title', () => {
        renderModal();

        expect(screen.getByRole('textbox')).toHaveValue('existing header');
        expect(screen.getByRole('heading', {name: 'Edit Header for Town Square'})).toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Save'})).toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Cancel'})).toBeInTheDocument();
    });

    it('uses the short title for DM and GM channels', () => {
        const dm = TestHelper.getChannelMock({id: 'dm_id', type: 'D', display_name: 'someone', header: ''});
        renderModal({channel: dm});

        expect(screen.getByRole('heading', {name: 'Edit Header'})).toBeInTheDocument();
    });

    it('saves the trimmed header through patchChannel and closes on success', async () => {
        const {patchChannel} = renderModal();

        const textarea = screen.getByRole('textbox');
        await userEvent.clear(textarea);
        await userEvent.type(textarea, '   new header   ');
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(patchChannel).toHaveBeenCalledTimes(1);
        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'new header'});
        await waitFor(() => expect(isModalHiding()).toBe(true));
    });

    it('shows the server error inline and stays open when saving fails', async () => {
        const patchChannel = jest.fn().mockResolvedValue({error: {id: 'api.error', message: 'Something went wrong on the server'}});
        renderModal({actions: {patchChannel}});

        await userEvent.click(screen.getByRole('button', {name: 'Save'}));

        expect(await screen.findByText('Something went wrong on the server')).toBeInTheDocument();
        expect(isModalHiding()).toBe(false);
        expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
    });

    it('shows an error and disables Save when the header is longer than the limit', async () => {
        const {patchChannel} = renderModal();

        fireEvent.change(screen.getByRole('textbox'), {target: {value: 'a'.repeat(CHANNEL_HEADER_MAX_LENGTH + 1)}});

        expect(screen.getByText(`The text entered exceeds the character limit. The channel header is limited to ${CHANNEL_HEADER_MAX_LENGTH} characters.`)).toBeInTheDocument();
        const saveButton = screen.getByRole('button', {name: 'Save'});
        expect(saveButton).toBeDisabled();

        await userEvent.click(saveButton);
        expect(patchChannel).not.toHaveBeenCalled();
    });

    it('allows a header of exactly the limit', async () => {
        const {patchChannel} = renderModal();

        fireEvent.change(screen.getByRole('textbox'), {target: {value: 'a'.repeat(CHANNEL_HEADER_MAX_LENGTH)}});

        expect(screen.queryByText(/exceeds the character limit/)).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', {name: 'Save'}));
        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'a'.repeat(CHANNEL_HEADER_MAX_LENGTH)});
    });

    it('closes without saving on Cancel', async () => {
        const {patchChannel} = renderModal();

        await userEvent.click(screen.getByRole('button', {name: 'Cancel'}));

        expect(patchChannel).not.toHaveBeenCalled();
        await waitFor(() => expect(isModalHiding()).toBe(true));
    });

    it('saves on Enter when ctrlSend is off', async () => {
        const {patchChannel} = renderModal({ctrlSend: false});

        const textarea = screen.getByRole('textbox');
        await userEvent.click(textarea);
        await userEvent.keyboard('{Enter}');

        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'existing header'});
    });

    it('does not save on plain Enter but saves on Ctrl+Enter when ctrlSend is on', async () => {
        const {patchChannel} = renderModal({ctrlSend: true});

        const textarea = screen.getByRole('textbox');
        await userEvent.click(textarea);
        await userEvent.keyboard('{Enter}');
        expect(patchChannel).not.toHaveBeenCalled();

        await userEvent.keyboard('{Control>}{Enter}{/Control}');
        expect(patchChannel).toHaveBeenCalledTimes(1);
        expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'existing header'});
    });
});
