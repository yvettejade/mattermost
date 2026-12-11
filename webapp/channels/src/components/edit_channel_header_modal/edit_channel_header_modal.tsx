// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useRef, useState} from 'react';
import type {ChangeEvent, KeyboardEvent} from 'react';
import {Modal} from 'react-bootstrap';
import {FormattedMessage, useIntl} from 'react-intl';

import {Button} from '@mattermost/shared/components/button';
import type {Channel} from '@mattermost/types/channels';

import type {ActionResult} from 'mattermost-redux/types/actions';

import Constants from 'utils/constants';
import * as Keyboard from 'utils/keyboard';
import * as Utils from 'utils/utils';

// Keep in sync with HEADER_MAX_LENGTH in channel_settings_modal/channel_settings_info_tab.tsx
export const HEADER_MAX_LENGTH = 1024;

type Props = {
    onExited: () => void;
    channel?: Channel;
    ctrlSend: boolean;
    actions: {
        patchChannel: (channelId: string, patch: Partial<Channel>) => Promise<ActionResult>;
    };
}

type ServerError = {
    message: string;
}

export default function EditChannelHeaderModal({channel, ctrlSend, onExited, actions}: Props) {
    const {formatMessage} = useIntl();
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [header, setHeader] = useState(channel?.header || '');
    const [serverError, setServerError] = useState<ServerError | null>(null);
    const [show, setShow] = useState(true);
    const [requestStarted, setRequestStarted] = useState(false);

    const trimmedHeader = header.trim();
    const isTooLong = trimmedHeader.length > HEADER_MAX_LENGTH;
    const isConversation = channel?.type === Constants.DM_CHANNEL || channel?.type === Constants.GM_CHANNEL;

    const handleEntering = useCallback(() => {
        if (textareaRef.current) {
            Utils.placeCaretAtEnd(textareaRef.current);
        }
    }, []);

    const handleHide = useCallback(() => {
        setShow(false);
    }, []);

    const handleSave = useCallback(async () => {
        if (!channel || isTooLong || requestStarted) {
            return;
        }

        setRequestStarted(true);

        const {data, error} = await actions.patchChannel(channel.id, {header: trimmedHeader});

        setServerError(error || null);
        setRequestStarted(false);

        if (data) {
            setShow(false);
        }
    }, [actions, channel, isTooLong, requestStarted, trimmedHeader]);

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (Utils.isUnhandledLineBreakKeyCombo(e)) {
            e.preventDefault();
            setHeader(Utils.insertLineBreakFromKeyEvent(e.nativeEvent));
        } else if (ctrlSend && Keyboard.isKeyPressed(e, Constants.KeyCodes.ENTER) && e.ctrlKey) {
            e.preventDefault();
            handleSave();
        } else if (!ctrlSend && Keyboard.isKeyPressed(e, Constants.KeyCodes.ENTER) && !e.shiftKey && !e.altKey) {
            e.preventDefault();
            handleSave();
        }
    };

    const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setHeader(e.target.value);
    };

    const title = isConversation || !channel?.display_name ? formatMessage({
        id: 'edit_channel_header_modal.title_dm',
        defaultMessage: 'Edit Header',
    }) : formatMessage({
        id: 'edit_channel_header_modal.title',
        defaultMessage: 'Edit Header for {channel}',
    }, {
        channel: channel.display_name,
    });

    return (
        <Modal
            dialogClassName='a11y__modal'
            show={show}
            onHide={handleHide}
            onEntering={handleEntering}
            onExited={onExited}
            role='none'
            aria-labelledby='editChannelHeaderModalLabel'
        >
            <Modal.Header closeButton={true}>
                <Modal.Title
                    componentClass='h1'
                    id='editChannelHeaderModalLabel'
                >
                    {title}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p>
                    <FormattedMessage
                        id='edit_channel_header_modal.description'
                        defaultMessage='Edit the text appearing next to the channel name in the header.'
                    />
                </p>
                <textarea
                    ref={textareaRef}
                    id='editChannelHeaderTextarea'
                    className='form-control no-resize'
                    rows={6}
                    value={header}
                    placeholder={formatMessage({id: 'edit_channel_header_modal.placeholder', defaultMessage: 'Enter the Channel Header'})}
                    onKeyDown={handleKeyDown}
                    onChange={handleChange}
                    aria-label={title}
                />
                {isTooLong && (
                    <div className='form-group has-error'>
                        <br/>
                        <label
                            className='control-label'
                            role='alert'
                        >
                            {formatMessage({
                                id: 'edit_channel_header_modal.error',
                                defaultMessage: 'The text entered exceeds the character limit. The channel header is limited to {maxLength} characters.',
                            }, {
                                maxLength: HEADER_MAX_LENGTH,
                            })}
                        </label>
                    </div>
                )}
                {serverError && (
                    <div className='form-group has-error'>
                        <br/>
                        <label className='control-label'>{serverError.message}</label>
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button
                    type='button'
                    emphasis='tertiary'
                    onClick={handleHide}
                >
                    <FormattedMessage
                        id='edit_channel_header_modal.cancel'
                        defaultMessage='Cancel'
                    />
                </Button>
                <Button
                    type='button'
                    emphasis='primary'
                    disabled={requestStarted || isTooLong}
                    onClick={handleSave}
                >
                    <FormattedMessage
                        id='edit_channel_header_modal.save'
                        defaultMessage='Save'
                    />
                </Button>
            </Modal.Footer>
        </Modal>
    );
}
