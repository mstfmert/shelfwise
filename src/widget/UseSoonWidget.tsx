import { FlexWidget, IconWidget, TextWidget } from 'react-native-android-widget';

import type { StorageLocation } from '@/domain/pantry';
import type { Palette } from '@/ui/theme';

import type { UseSoonModel, WidgetRow } from './model';

type Hex = `#${string}`;
const hex = (color: string) => color as Hex;

/** Material Community Icons code points (the font is bundled for the widget in app.json). */
const ICONS = {
  leaf: 983850,
  basket: 987521,
  fridge: 983695,
  freezer: 984855,
  pantry: 986951,
} as const;
const glyph = (codePoint: number) => String.fromCodePoint(codePoint);
const LOCATION_GLYPH: Record<StorageLocation, string> = {
  fridge: glyph(ICONS.fridge),
  freezer: glyph(ICONS.freezer),
  pantry: glyph(ICONS.pantry),
};

const FONT = { regular: 'Inter_400Regular', semiBold: 'Inter_600SemiBold', bold: 'Inter_700Bold' };
const ICON_FONT = 'MaterialCommunityIcons';

function Row({ row, palette }: { row: WidgetRow; palette: Palette }) {
  const status = palette.status[row.status];
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: `shelfwise://item/${row.id}` }}
      accessibilityLabel={`${row.name}, ${row.detail}`}
      style={{
        width: 'match_parent',
        height: 34,
        flexDirection: 'row',
        alignItems: 'center',
        flexGap: 8,
      }}
    >
      <IconWidget
        icon={LOCATION_GLYPH[row.location]}
        font={ICON_FONT}
        size={16}
        style={{ color: hex(palette.textMuted) }}
      />
      <FlexWidget style={{ flex: 1 }}>
        <TextWidget
          text={row.name}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 14, fontFamily: FONT.semiBold, color: hex(palette.text) }}
        />
      </FlexWidget>
      <FlexWidget
        style={{
          backgroundColor: hex(status.background),
          borderRadius: 10,
          paddingHorizontal: 8,
          paddingVertical: 3,
        }}
      >
        <TextWidget
          text={row.detail}
          maxLines={1}
          style={{ fontSize: 12, fontFamily: FONT.semiBold, color: hex(status.text) }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

/** Home screen widget: the pantry items to use first. Tapping a row opens that item. */
export function UseSoonWidget({ model, palette }: { model: UseSoonModel; palette: Palette }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={model.label}
      style={{
        width: 'match_parent',
        height: 'match_parent',
        backgroundColor: hex(palette.surface),
        borderRadius: 24,
        padding: 12,
        flexDirection: 'column',
      }}
    >
      <FlexWidget
        style={{ width: 'match_parent', height: 36, flexDirection: 'row', alignItems: 'center', flexGap: 8 }}
      >
        <FlexWidget
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: hex(palette.primaryContainer),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <IconWidget
            icon={glyph(ICONS.leaf)}
            font={ICON_FONT}
            size={16}
            style={{ color: hex(palette.onPrimaryContainer) }}
          />
        </FlexWidget>
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget
            text={model.title}
            maxLines={1}
            style={{ fontSize: 15, fontFamily: FONT.bold, color: hex(palette.text) }}
          />
        </FlexWidget>
        <TextWidget
          text={model.summary}
          maxLines={1}
          style={{ fontSize: 12, fontFamily: FONT.regular, color: hex(palette.textMuted) }}
        />
      </FlexWidget>

      {model.empty ? (
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'shelfwise://add-item' }}
          accessibilityLabel={`${model.empty.title}. ${model.empty.body}`}
          style={{
            width: 'match_parent',
            height: 'match_parent',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            flexGap: 4,
          }}
        >
          <IconWidget
            icon={glyph(ICONS.basket)}
            font={ICON_FONT}
            size={28}
            style={{ color: hex(palette.primary) }}
          />
          <TextWidget
            text={model.empty.title}
            style={{ fontSize: 14, fontFamily: FONT.semiBold, color: hex(palette.text), textAlign: 'center' }}
          />
          <TextWidget
            text={model.empty.body}
            maxLines={2}
            style={{
              fontSize: 12,
              fontFamily: FONT.regular,
              color: hex(palette.textMuted),
              textAlign: 'center',
            }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', paddingTop: 4 }}>
          {model.rows.map((row) => (
            <Row key={row.id} row={row} palette={palette} />
          ))}
          {model.more ? (
            <TextWidget
              text={model.more}
              style={{ fontSize: 12, fontFamily: FONT.regular, color: hex(palette.textMuted), marginTop: 2 }}
            />
          ) : null}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
