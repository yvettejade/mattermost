// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import * as modalActions from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';
import {WithTestMenuContext} from 'components/menu/menu_context_test';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import EditConversationHeader from './edit_conversation_header';

describe('components/ChannelHeaderMenu/MenuItems/EditConversationHeader', () => {
    const channel = TestHelper.getChannelMock({type: 'D', header: 'Test Header'});

    beforeEach(() => {
        jest.spyOn(modalActions, 'openModal');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('renders the Edit Header menu item', () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
        );

        expect(screen.getByText('Edit Header')).toBeInTheDocument();
    });

    test('opens the Edit Header dialog for the channel on click', async () => {
        renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
        );

        await userEvent.click(screen.getByText('Edit Header'));

        expect(modalActions.openModal).toHaveBeenCalledTimes(1);
        expect(modalActions.openModal).toHaveBeenCalledWith({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        });
    });
});
