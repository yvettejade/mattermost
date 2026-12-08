// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {DeepPartial} from '@mattermost/types/utilities';

import * as modalActions from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';
import {WithTestMenuContext} from 'components/menu/menu_context_test';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {ModalIdentifiers} from 'utils/constants';
import {TestHelper} from 'utils/test_helper';

import type {GlobalState} from 'types/store';

import EditConversationHeader from './edit_conversation_header';

const CURRENT_USER_ID = 'current_user_id';
const TEAMMATE_ID = 'teammate_id';

describe('components/ChannelHeaderMenu/MenuItems/EditConversationHeader', () => {
    const dmChannel = TestHelper.getChannelMock({
        id: 'dm_channel_id',
        type: 'D',
        name: `${CURRENT_USER_ID}__${TEAMMATE_ID}`,
        delete_at: 0,
    });
    const gmChannel = TestHelper.getChannelMock({
        id: 'gm_channel_id',
        type: 'G',
        name: 'gm-name',
        delete_at: 0,
    });

    function getState(options: {
        currentUserRoles?: string;
        teammateOverrides?: Partial<ReturnType<typeof TestHelper.getUserMock>>;
        channels?: Array<ReturnType<typeof TestHelper.getChannelMock>>;
    } = {}): DeepPartial<GlobalState> {
        const channels = options.channels ?? [dmChannel, gmChannel];
        return {
            entities: {
                channels: {
                    channels: Object.fromEntries(channels.map((c) => [c.id, c])),
                },
                users: {
                    currentUserId: CURRENT_USER_ID,
                    profiles: {
                        [CURRENT_USER_ID]: TestHelper.getUserMock({id: CURRENT_USER_ID, roles: options.currentUserRoles ?? 'system_user'}),
                        [TEAMMATE_ID]: TestHelper.getUserMock({id: TEAMMATE_ID, ...options.teammateOverrides}),
                    },
                },
            },
        };
    }

    function renderItem(channel: ReturnType<typeof TestHelper.getChannelMock>, state: DeepPartial<GlobalState>) {
        return renderWithContext(
            <WithTestMenuContext>
                <EditConversationHeader channel={channel}/>
            </WithTestMenuContext>,
            state,
        );
    }

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('renders for a DM and opens the edit header modal on click', async () => {
        const openModalSpy = jest.spyOn(modalActions, 'openModal');
        renderItem(dmChannel, getState());

        const item = screen.getByText('Edit Header');
        expect(item).toBeInTheDocument();

        await userEvent.click(item);

        expect(openModalSpy).toHaveBeenCalledTimes(1);
        expect(openModalSpy).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel: dmChannel},
        }));
    });

    test('renders for a GM and opens the edit header modal on click', async () => {
        const openModalSpy = jest.spyOn(modalActions, 'openModal');
        renderItem(gmChannel, getState());

        await userEvent.click(screen.getByText('Edit Header'));

        expect(openModalSpy).toHaveBeenCalledWith(expect.objectContaining({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogProps: {channel: gmChannel},
        }));
    });

    test('is hidden for a bot DM', () => {
        renderItem(dmChannel, getState({teammateOverrides: {is_bot: true}}));

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    test('is hidden for archived DM and GM channels', () => {
        const archivedDM = {...dmChannel, delete_at: 1};
        const archivedGM = {...gmChannel, delete_at: 1};

        const {unmount} = renderItem(archivedDM, getState({channels: [archivedDM, archivedGM]}));
        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
        unmount();

        renderItem(archivedGM, getState({channels: [archivedDM, archivedGM]}));
        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    test('is hidden for a guest in a DM with a deactivated user', () => {
        renderItem(dmChannel, getState({currentUserRoles: 'system_guest', teammateOverrides: {delete_at: 123}}));

        expect(screen.queryByText('Edit Header')).not.toBeInTheDocument();
    });

    test('is shown for a guest in a DM with an active user', () => {
        renderItem(dmChannel, getState({currentUserRoles: 'system_guest'}));

        expect(screen.getByText('Edit Header')).toBeInTheDocument();
    });

    test('is shown for a regular user in a DM with a deactivated user', () => {
        renderItem(dmChannel, getState({teammateOverrides: {delete_at: 123}}));

        expect(screen.getByText('Edit Header')).toBeInTheDocument();
    });
});
