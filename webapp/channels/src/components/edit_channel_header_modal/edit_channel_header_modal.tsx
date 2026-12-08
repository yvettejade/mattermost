// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useCallback, useRef, useState} from 'react';
import type {ChangeEvent} from 'react';
import {Modal} from 'react-bootstrap';
import {FormattedMessage, useIntl} from 'react-intl';

import {Button} from '@mattermost/shared/components/button';
import type {Channel} from '@mattermost/types/channels';

import type {ActionResult} from 'mattermost-redux/types/actions';

import Constants from 'utils/constants';
import * as Keyboard from 'utils/keyboard';
import * as Utils from 'utils/utils';

export const CHANNEL_HEADER_MAX_LENGTH = 1024;

type Props = {
    onExited: () => void;
    channel?: Channel;
    ctrlSend: boolean;
    actions: {
        patchChannel: (channelId: string, patch: Partial<Channel>) => Promise<ActionResult>;
    };
}

export function EditChannelHeaderModal({channel, ctrlSend, onExited, actions}: Props) {
    const {formatMessage} = useIntl();
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const [show, setShow] = useState(true);
    const [header, setHeader] = useState(channel?.header || '');
    const [serverError, setServerError] = useState<string | null>(null);
    const [requestStarted, setRequestStarted] = useState(false);

    const trimmedHeader = header.trim();
    const isTooLong = Array.from(trimmedHeader).length > CHANNEL_HEADER_MAX_LENGTH;
    const isDirectOrGroup = channel?.type === Constants.DM_CHANNEL || channel?.type === Constants.GM_CHANNEL;

    const handleEntering = useCallback(() => {
        if (textareaRef.current) {
            Utils.placeCaretAtEnd(textareaRef.current);
        }
    }, []);

    const handleHide = useCallback(() => {
        setShow(false);
    }, []);

    const handleSave = useCallback(async () => {
        if (!channel || requestStarted || isTooLong) {
            return;
        }

        setRequestStarted(true);

        const {data, error} = await actions.patchChannel(channel.id, {header: trimmedHeader});

        setServerError(error ? (error.message || String(error)) : null);
        setRequestStarted(false);

        if (data) {
            setShow(false);
        }
    }, [actions, channel, requestStarted, isTooLong, trimmedHeader]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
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

    let title;
    if (isDirectOrGroup || !channel?.display_name) {
        title = (
            <FormattedMessage
                id='edit_channel_header_modal.title_dm'
                defaultMessage='Edit Header'
            />
        );
    } else {
        title = (
            <FormattedMessage
                id='edit_channel_header_modal.title'
                defaultMessage='Edit Header for {channel}'
                values={{channel: <span className='name'>{channel.display_name}</span>}}
            />
        );
    }

    const errorMessage = isTooLong ? (
        <FormattedMessage
            id='edit_channel_header_modal.error'
            defaultMessage='The text entered exceeds the character limit. The channel header is limited to {maxLength} characters.'
            values={{maxLength: CHANNEL_HEADER_MAX_LENGTH}}
        />
    ) : null;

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
                    id='editChannelHeaderTextbox'
                    ref={textareaRef}
                    className='form-control no-resize'
                    rows={6}
                    placeholder={formatMessage({id: 'edit_channel_header_modal.placeholder', defaultMessage: 'Enter the Channel Header'})}
                    aria-label={formatMessage({id: 'edit_channel_header_modal.title_dm', defaultMessage: 'Edit Header'})}
                    value={header}
                    onKeyDown={handleKeyDown}
                    onChange={handleChange}
                />
                {errorMessage && (
                    <div className='form-group has-error'>
                        <br/>
                        <label
                            id='editChannelHeaderLengthError'
                            className='control-label'
                            role='alert'
                        >
                            {errorMessage}
                        </label>
                    </div>
                )}
                {serverError && (
                    <div className='form-group has-error'>
                        <br/>
                        <label
                            id='editChannelHeaderServerError'
                            className='control-label'
                            role='alert'
                        >
                            {serverError}
                        </label>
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

export default EditChannelHeaderModal;
