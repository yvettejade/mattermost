// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Channel} from '@mattermost/types/channels';

import {Permissions} from 'mattermost-redux/constants';
import {getMyChannelMember} from 'mattermost-redux/selectors/entities/channels';
import {haveIChannelPermission} from 'mattermost-redux/selectors/entities/roles';

import Constants from 'utils/constants';

import type {GlobalState} from 'types/store';

// Mirrors the server: DM/GM headers can be edited by any member, while public and
// private channels require the matching manage_*_channel_properties permission.
export function canEditChannelHeader(state: GlobalState, channel?: Channel): boolean {
    if (!channel) {
        return false;
    }

    if (channel.type === Constants.DM_CHANNEL || channel.type === Constants.GM_CHANNEL) {
        return Boolean(getMyChannelMember(state, channel.id));
    }

    const permission = channel.type === Constants.PRIVATE_CHANNEL ? Permissions.MANAGE_PRIVATE_CHANNEL_PROPERTIES : Permissions.MANAGE_PUBLIC_CHANNEL_PROPERTIES;
    return haveIChannelPermission(state, channel.team_id, channel.id, permission);
}
