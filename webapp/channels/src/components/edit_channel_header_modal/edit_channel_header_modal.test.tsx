// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {Channel} from '@mattermost/types/channels';

import {renderWithContext, screen, userEvent, waitFor} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import EditChannelHeaderModal, {HEADER_MAX_LENGTH} from './edit_channel_header_modal';

describe('components/EditChannelHeaderModal', () => {
    const channel = TestHelper.getChannelMock({
        id: 'channel_id',
        display_name: 'Town Square',
        header: 'current header',
    });

    function renderModal(overrides: {
        channel?: Channel;
        ctrlSend?: boolean;
        onExited?: () => void;
        patchChannel?: jest.Mock;
    } = {}) {
        const patchChannel = overrides.patchChannel ?? jest.fn().mockResolvedValue({data: true});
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

    const limitErrorText = `The text entered exceeds the character limit. The channel header is limited to ${HEADER_MAX_LENGTH} characters.`;

    it('prefills the textarea with the current header and shows the channel name in the title', () => {
        renderModal();

        expect(screen.getByRole('textbox')).toHaveValue('current header');
        expect(screen.getByRole('heading', {name: 'Edit Header for Town Square'})).toBeInTheDocument();
    });

    it.each(['D', 'G'] as const)('uses the generic title for %s channels', (type) => {
        renderModal({channel: {...channel, type, display_name: 'someone'}});

        expect(screen.getByRole('heading', {name: 'Edit Header'})).toBeInTheDocument();
        expect(screen.queryByText(/Edit Header for/)).not.toBeInTheDocument();
    });

    describe('save', () => {
        it('calls patchChannel with the trimmed header and closes on success', async () => {
            const {patchChannel} = renderModal();

            const textarea = screen.getByRole('textbox');
            await userEvent.clear(textarea);
            await userEvent.type(textarea, '   new header   ');
            await userEvent.click(screen.getByRole('button', {name: 'Save'}));

            expect(patchChannel).toHaveBeenCalledTimes(1);
            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'new header'});

            await waitFor(() => {
                expect(screen.getByRole('dialog').classList.contains('in')).toBe(false);
            });
        });

        it('allows clearing the header', async () => {
            const {patchChannel} = renderModal();

            await userEvent.clear(screen.getByRole('textbox'));
            await userEvent.click(screen.getByRole('button', {name: 'Save'}));

            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: ''});
        });

        it('shows the server error inline and stays open on failure', async () => {
            const patchChannel = jest.fn().mockResolvedValue({error: {id: 'api.some_error', message: 'Something went wrong on the server'}});
            renderModal({patchChannel});

            await userEvent.click(screen.getByRole('button', {name: 'Save'}));

            expect(await screen.findByText('Something went wrong on the server')).toBeInTheDocument();
            expect(screen.getByRole('dialog').classList.contains('in')).toBe(true);
            expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
        });

        it('submits on Enter when ctrl+enter to send is off', async () => {
            const {patchChannel} = renderModal({ctrlSend: false});

            await userEvent.type(screen.getByRole('textbox'), '{Enter}');

            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'current header'});
        });

        it('does not submit on plain Enter when ctrl+enter to send is on', async () => {
            const {patchChannel} = renderModal({ctrlSend: true});

            await userEvent.type(screen.getByRole('textbox'), '{Enter}');

            expect(patchChannel).not.toHaveBeenCalled();
        });

        it('submits on Ctrl+Enter when ctrl+enter to send is on', async () => {
            const {patchChannel} = renderModal({ctrlSend: true});

            await userEvent.type(screen.getByRole('textbox'), '{Control>}{Enter}{/Control}');

            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'current header'});
        });
    });

    describe('cancel', () => {
        it('closes without saving', async () => {
            const {patchChannel} = renderModal();

            await userEvent.click(screen.getByRole('button', {name: 'Cancel'}));

            expect(patchChannel).not.toHaveBeenCalled();
            await waitFor(() => {
                expect(screen.getByRole('dialog').classList.contains('in')).toBe(false);
            });
        });
    });

    describe('length limit', () => {
        it('allows exactly the maximum length', async () => {
            const header = 'a'.repeat(HEADER_MAX_LENGTH);
            const {patchChannel} = renderModal({channel: {...channel, header}});

            expect(screen.queryByText(limitErrorText)).not.toBeInTheDocument();
            await userEvent.click(screen.getByRole('button', {name: 'Save'}));

            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header});
        });

        it('shows an error and cannot be saved when over the maximum length', async () => {
            const header = 'a'.repeat(HEADER_MAX_LENGTH + 1);
            const {patchChannel} = renderModal({channel: {...channel, header}});

            expect(screen.getByText(limitErrorText)).toBeInTheDocument();

            const saveButton = screen.getByRole('button', {name: 'Save'});
            expect(saveButton).toBeDisabled();

            await userEvent.click(saveButton);
            await userEvent.type(screen.getByRole('textbox'), '{Enter}');

            expect(patchChannel).not.toHaveBeenCalled();
        });

        it('shows the error as soon as the typed text exceeds the limit and clears it when shortened', async () => {
            renderModal({channel: {...channel, header: 'a'.repeat(HEADER_MAX_LENGTH)}});

            const textarea = screen.getByRole('textbox');
            await userEvent.type(textarea, 'b');
            expect(screen.getByText(limitErrorText)).toBeInTheDocument();
            expect(screen.getByRole('button', {name: 'Save'})).toBeDisabled();

            await userEvent.type(textarea, '{Backspace}');
            expect(screen.queryByText(limitErrorText)).not.toBeInTheDocument();
            expect(screen.getByRole('button', {name: 'Save'})).toBeEnabled();
        });

        it('does not count surrounding whitespace toward the limit', async () => {
            const header = ' '.repeat(10) + 'a'.repeat(HEADER_MAX_LENGTH) + ' '.repeat(10);
            const {patchChannel} = renderModal({channel: {...channel, header}});

            expect(screen.queryByText(limitErrorText)).not.toBeInTheDocument();
            await userEvent.click(screen.getByRole('button', {name: 'Save'}));

            expect(patchChannel).toHaveBeenCalledWith('channel_id', {header: 'a'.repeat(HEADER_MAX_LENGTH)});
        });
    });
});
