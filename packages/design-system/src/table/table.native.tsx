// NATIVE LEAF — RN primitives over @insolvia-ai/tokens.
//
// React Native has no table elements, so every piece of structure the web leaf
// gets free from `<table>` is asserted here by hand: `role="table"`, `row`,
// `columnheader`, `cell`. RN's `Role` union carries none of them, and
// react-native-web forwards the string to the DOM regardless — the same
// omission select.native.tsx documents for `listbox`, and the same contained
// cast.
//
// BE HONEST ABOUT WHAT THIS IS. A grid of Views with ARIA roles is not a
// `<table>`: a screen reader on the web gets most of the way there, and on a
// real device the platform has no table navigation mode to enter. For a wide
// data table on native, a list of cards usually serves a user better than a
// table that has to be scrolled in two directions. This exists so a
// cross-platform screen can render one, not to claim parity that is not there.
import * as React from 'react';
import { ScrollView, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import {
  useNativeBorderWidths,
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  isLastRow,
  isStripedRow,
  rowHeight,
  rowHeightCompact,
  TableContext,
  TableRowPositionContext,
  useRowPosition,
  useTableContext,
  type TableRootOwnProps,
} from './table.props';

/** Applies a role react-native-web forwards but RN's own types do not admit. */
function webRole(role: string): Partial<ViewProps> {
  return { role } as unknown as Partial<ViewProps>;
}

/**
 * Wraps a section's rows in their position — the same wrapping the web leaf
 * does, so both agree on which row is "even" and which is "last". This leaf
 * has no selectors to fall back on; see table.props.ts.
 */
function positioned(children: React.ReactNode, striping: boolean): React.ReactNode {
  const rows = React.Children.toArray(children);
  return rows.map((row, index) => (
    <TableRowPositionContext.Provider
      key={index}
      value={{ index, isLast: index === rows.length - 1, striping }}
    >
      {row}
    </TableRowPositionContext.Provider>
  ));
}

export interface TableRootProps extends ViewProps, TableRootOwnProps {
  caption?: React.ReactNode;
  children?: React.ReactNode;
}

// Set by `Foot` so its cells take the web leaf's `<tfoot>` `font-medium`,
// which on web arrives by cascade.
const TableFootContext = React.createContext(false);

const TableRoot = ({
  striped = false,
  dense = false,
  caption,
  style,
  children,
  ...props
}: TableRootProps) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  const ctx = React.useMemo(() => ({ striped, dense }), [striped, dense]);
  const table = (
    <View {...webRole('table')} style={[styles.table, style]} {...props}>
      {children}
    </View>
  );
  return (
    <TableContext.Provider value={ctx}>
      <View style={styles.wrapper}>
        {caption === undefined ? null : (
          <Text style={[styles.caption, { fontFamily: body }, { color: c.muted }]}>{caption}</Text>
        )}
        {/* Horizontal scroll, matching the web leaf's `overflow-x-auto`: a
            table wider than its column must scroll itself rather than take
            the screen's layout with it.

            `contentContainerStyle={{ flexGrow: 1 }}` is load-bearing. A
            horizontal ScrollView sizes its content to CONTENT, so `flex: 1`
            cells have no definite width to divide and collapse to their
            `minWidth` — measured at 360px against the web leaf's 522px in the
            same pane, which read as a table that had given up on the right
            third of its column. `flexGrow` makes the content container at
            least as wide as the viewport, so the cells divide the real width
            and only scroll once their minimums genuinely exceed it. */}
        {/* Compact is the web leaf's `table-fixed`: the table is exactly as
            wide as its column and a long cell ends in an ellipsis, so there
            is nothing to scroll — and inside an unbounded ScrollView a
            one-line Text would never be made to truncate. */}
        {compact ? (
          table
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {table}
          </ScrollView>
        )}
      </View>
    </TableContext.Provider>
  );
};

const TableHead = ({ style, children, ...props }: ViewProps & { children?: React.ReactNode }) => {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  const r = useNativeRadii();
  return (
    // The rule runs straight under the rounded fill, not round its corners:
    // on web the `<thead>` carries the border and the `<th>`s the rounded fill.
    <View
      {...webRole('rowgroup')}
      style={[{ borderBottomWidth: bw.hairline, borderBottomColor: c.line }, style]}
      {...props}
    >
      <View style={{ backgroundColor: c.header, borderRadius: r.md }}>
        {positioned(children, false)}
      </View>
    </View>
  );
};

const TableBody = ({ style, children, ...props }: ViewProps & { children?: React.ReactNode }) => (
  <View {...webRole('rowgroup')} style={style} {...props}>
    {positioned(children, true)}
  </View>
);

const TableFoot = ({ style, children, ...props }: ViewProps & { children?: React.ReactNode }) => {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  return (
    <View
      {...webRole('rowgroup')}
      style={[{ borderTopWidth: bw.hairline, borderTopColor: c.line }, style]}
      {...props}
    >
      <TableFootContext.Provider value>{positioned(children, false)}</TableFootContext.Provider>
    </View>
  );
};

const TableRow = ({ style, children, ...props }: ViewProps & { children?: React.ReactNode }) => {
  const { striped, dense } = useTableContext('Row');
  const position = useRowPosition();
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  const compact = useNativeDensity() === 'compact';
  return (
    <View
      {...webRole('row')}
      style={[
        styles.row,
        {
          minHeight: (compact ? rowHeightCompact : rowHeight)[dense ? 'dense' : 'normal'],
          borderBottomWidth: bw.hairline,
          borderBottomColor: c.line,
        },
        // The section owns its bottom edge, so the last row drops its own rule
        // — the native counterpart of the web leaf's `last:border-b-0`.
        isLastRow(position) ? styles.lastRow : null,
        striped && isStripedRow(position) ? { backgroundColor: c.surfaceAlt } : null,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
};

export interface TableCellProps extends ViewProps {
  children?: React.ReactNode;
  /** Fixed column width. Without one, cells share the row evenly. */
  width?: number | undefined;
}

const TableHeaderCell = ({ style, width, children, ...props }: TableCellProps) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  return (
    <View
      {...webRole('columnheader')}
      style={[
        styles.cell,
        width === undefined ? [styles.flexCell, compact && styles.flexCellFixed] : { width },
        style,
      ]}
      {...props}
    >
      <Text
        numberOfLines={compact ? 1 : undefined}
        style={[
          styles.headerText,
          compact ? styles.headerTextCompact : null,
          { fontFamily: body },
          { color: c.muted },
        ]}
      >
        {children}
      </Text>
    </View>
  );
};

const TableCell = ({ style, width, children, ...props }: TableCellProps) => {
  const inFoot = React.useContext(TableFootContext);
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  return (
    <View
      {...webRole('cell')}
      style={[
        styles.cell,
        width === undefined ? [styles.flexCell, compact && styles.flexCellFixed] : { width },
        style,
      ]}
      {...props}
    >
      {/* A string child is wrapped so it inherits the ink colour; anything
          else is passed through, because a cell may hold a Badge or a Button
          that owns its own colour. */}
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text
          numberOfLines={compact ? 1 : undefined}
          style={[
            compact ? textScale.ui : styles.cellText,
            inFoot ? styles.footText : null,
            { fontFamily: body },
            { color: c.ink },
          ]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
};

export const Table = {
  Root: TableRoot,
  Head: TableHead,
  Body: TableBody,
  Foot: TableFoot,
  Row: TableRow,
  HeaderCell: TableHeaderCell,
  Cell: TableCell,
};

const styles = StyleSheet.create({
  wrapper: { width: '100%' },
  scrollContent: { flexGrow: 1 },
  caption: { ...textScale.sm, paddingBottom: spacing.sm },
  table: { minWidth: '100%' },
  row: { flexDirection: 'row', alignItems: 'center' },
  lastRow: { borderBottomWidth: 0 },
  cell: { justifyContent: 'center', paddingHorizontal: spacing.sm },
  flexCell: { flex: 1, minWidth: 120 },
  // `table-fixed` imposes no minimum: the column shrinks and its text truncates.
  flexCellFixed: { minWidth: 0 },
  footText: { fontWeight: '500' },
  headerText: { ...textScale.sm, fontWeight: '600' },
  headerTextCompact: { ...textScale.xs, fontWeight: '500' },
  cellText: { ...textScale.sm },
});
