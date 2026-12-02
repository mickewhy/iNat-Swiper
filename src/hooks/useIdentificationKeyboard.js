import { useEffect, useRef } from 'react';
import { Keyboard } from 'react-native';

export default function useIdentificationKeyboard({
    visible,
    commentExpanded,
    setCommentExpanded,
}) {
    const identificationListRef = useRef(null);
    const identificationListHeightRef = useRef(0);
    const identificationListOffsetRef = useRef(0);
    const keyboardScrollAnchorRef = useRef(null);

    useEffect(() => {
        if (!visible || !commentExpanded) return undefined;

        const subscription = Keyboard.addListener('keyboardDidShow', () => {
            if (!keyboardScrollAnchorRef.current) return;
            keyboardScrollAnchorRef.current.keyboardShown = true;
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const anchor = keyboardScrollAnchorRef.current;
                if (!anchor?.keyboardShown) return;
                const heightChange = anchor.height - identificationListHeightRef.current;
                const offset = Math.max(anchor.offset + heightChange, 0);
                identificationListRef.current?.scrollTo({ y: offset, animated: false });
                identificationListOffsetRef.current = offset;
                keyboardScrollAnchorRef.current = null;
            }));
        });

        return () => subscription.remove();
    }, [visible, commentExpanded]);

    const handleComposerFocus = () => {
        keyboardScrollAnchorRef.current = {
            height: identificationListHeightRef.current,
            offset: identificationListOffsetRef.current,
        };
        setCommentExpanded(true);
    };

    const handleListLayout = ({ nativeEvent }) => {
        identificationListHeightRef.current = nativeEvent.layout.height;
    };

    const handleListScroll = ({ nativeEvent }) => {
        identificationListOffsetRef.current = nativeEvent.contentOffset.y;
    };

    const handleListScrollBeginDrag = () => {
        setCommentExpanded(false);
        Keyboard.dismiss();
    };

    return {
        identificationListRef,
        handleComposerFocus,
        handleListLayout,
        handleListScroll,
        handleListScrollBeginDrag,
    };
}
