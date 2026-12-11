// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';
import {FormattedMessage} from 'react-intl';
import {useDispatch, useSelector} from 'react-redux';

import type {Channel} from '@mattermost/types/channels';
import type {Team} from '@mattermost/types/teams';
import type {UserProfile} from '@mattermost/types/users';

import {Permissions} from 'mattermost-redux/constants';
import {haveIChannelPermission} from 'mattermost-redux/selectors/entities/roles';

import {openModal} from 'actions/views/modals';

import EditChannelHeaderModal from 'components/edit_channel_header_modal';

import {Constants, ModalIdentifiers} from 'utils/constants';
import {isChannelNamesMap} from 'utils/text_formatting';

import type {GlobalState} from 'types/store';

import {ChannelHeaderTextPopover} from './channel_header_text_popover';

interface Props {
    teamId?: Team['id'];
    channel: Channel;
    dmUser?: UserProfile;
}

export default function ChannelHeaderText(props: Props) {
    const dispatch = useDispatch();

    const isDMChannel = props.channel.type === Constants.DM_CHANNEL;
    const isConversation = isDMChannel || props.channel.type === Constants.GM_CHANNEL;
    const isBotDMChannel = isDMChannel && (props.dmUser?.is_bot ?? false);
    const isArchived = props.channel.delete_at !== 0;
    const headerText = isBotDMChannel ? props.dmUser?.bot_description ?? '' : props.channel?.header ?? '';
    const hasHeaderText = headerText.trim().length > 0;

    const propertiesPermission = props.channel.type === Constants.PRIVATE_CHANNEL ? Permissions.MANAGE_PRIVATE_CHANNEL_PROPERTIES : Permissions.MANAGE_PUBLIC_CHANNEL_PROPERTIES;
    const hasPropertiesPermission = useSelector((state: GlobalState) => haveIChannelPermission(state, props.teamId ?? props.channel.team_id, props.channel.id, propertiesPermission));

    if (!hasHeaderText) {
        if (isArchived || isBotDMChannel) {
            return null;
        }

        if (!isConversation && !hasPropertiesPermission) {
            return null;
        }

        const openEditHeaderModal = () => {
            dispatch(openModal({
                modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
                dialogType: EditChannelHeaderModal,
                dialogProps: {channel: props.channel},
            }));
        };

        return (
            <button
                type='button'
                className='style--none header-description__text'
                onClick={openEditHeaderModal}
            >
                <FormattedMessage
                    id='channel_header.headerText.addNewButton'
                    defaultMessage='Add a channel header'
                />
            </button>
        );
    }

    return (
        <ChannelHeaderTextPopover
            text={headerText}
            channelMentionsNameMap={
                isChannelNamesMap(props.channel?.props?.channel_mentions) ? props.channel.props.channel_mentions : undefined
            }
        />
    );
}
