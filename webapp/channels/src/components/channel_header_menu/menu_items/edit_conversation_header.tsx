// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {memo} from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch, useSelector} from 'react-redux';

import {PencilOutlineIcon} from '@mattermost/compass-icons/components';
import type {Channel} from '@mattermost/types/channels';

import {getDirectTeammate} from 'mattermost-redux/selectors/entities/channels';
import {getCurrentUser} from 'mattermost-redux/selectors/entities/users';
import {isGuest} from 'mattermost-redux/utils/user_utils';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';
import * as Menu from 'components/menu';

import {Constants, ModalIdentifiers} from 'utils/constants';

import type {GlobalState} from 'types/store';

type Props = {
    channel: Channel;
    id?: string;
}

const EditConversationHeader = ({channel, id = 'editConversationHeader'}: Props): JSX.Element | null => {
    const dispatch = useDispatch();
    const currentUser = useSelector(getCurrentUser);
    const teammate = useSelector((state: GlobalState) => getDirectTeammate(state, channel.id));

    const isDirect = channel.type === Constants.DM_CHANNEL;
    const isArchived = Boolean(channel.delete_at);
    const isBotDM = isDirect && Boolean(teammate?.is_bot);
    const isGuestWithDeactivatedTeammate = isDirect && Boolean(currentUser) && isGuest(currentUser.roles) && Boolean(teammate?.delete_at);

    if (isArchived || isBotDM || isGuestWithDeactivatedTeammate) {
        return null;
    }

    const handleEditHeader = () => {
        dispatch(openModal({
            modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
            dialogType: EditChannelHeaderModal,
            dialogProps: {channel},
        }));
    };

    return (
        <Menu.Item
            id={id}
            leadingElement={<PencilOutlineIcon size={18}/>}
            onClick={handleEditHeader}
            labels={
                <FormattedMessage
                    id='channel_header.setConversationHeader'
                    defaultMessage='Edit Header'
                />
            }
        />
    );
};

export default memo(EditConversationHeader);
