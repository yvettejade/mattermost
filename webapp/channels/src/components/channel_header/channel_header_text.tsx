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

import './channel_header_text.scss';

interface Props {
    teamId?: Team['id'];
    channel: Channel;
    dmUser?: UserProfile;
}

export default function ChannelHeaderText(props: Props) {
    const dispatch = useDispatch();
    const {channel} = props;

    const isDMChannel = channel.type === Constants.DM_CHANNEL;
    const isGMChannel = channel.type === Constants.GM_CHANNEL;
    const isBotDMChannel = isDMChannel && (props.dmUser?.is_bot ?? false);
    const isArchived = Boolean(channel.delete_at);

    const canManageProperties = useSelector((state: GlobalState) => {
        if (isDMChannel || isGMChannel) {
            return false;
        }
        const permission = channel.type === Constants.PRIVATE_CHANNEL ? Permissions.MANAGE_PRIVATE_CHANNEL_PROPERTIES : Permissions.MANAGE_PUBLIC_CHANNEL_PROPERTIES;
        return haveIChannelPermission(state, props.teamId ?? channel.team_id, channel.id, permission);
    });

    const headerText = isBotDMChannel ? props.dmUser?.bot_description ?? '' : channel?.header ?? '';
    const hasHeaderText = headerText.trim().length > 0;

    if (!hasHeaderText) {
        const canEditHeader = !isBotDMChannel && !isArchived && (isDMChannel || isGMChannel || canManageProperties);
        if (!canEditHeader) {
            return null;
        }

        const openEditHeaderModal = () => {
            dispatch(openModal({
                modalId: ModalIdentifiers.EDIT_CHANNEL_HEADER,
                dialogType: EditChannelHeaderModal,
                dialogProps: {channel},
            }));
        };

        return (
            <button
                type='button'
                id='channelHeaderAddHeaderButton'
                className='channel-header__add-header-button'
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
                isChannelNamesMap(channel?.props?.channel_mentions) ? channel.props.channel_mentions : undefined
            }
        />
    );
}
