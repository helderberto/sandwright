interface Offsets {
  readonly rowTop: number;
  readonly listTop: number;
  readonly scrollTop: number;
}

interface Row {
  readonly top: number;
  readonly height: number;
}

interface List {
  readonly scrollTop: number;
  readonly clientHeight: number;
}

// A row's offsetTop counts from its group, so measure it against the list itself.
export const highlightTop = ({ rowTop, listTop, scrollTop }: Offsets): number =>
  rowTop - listTop + scrollTop;

export const revealScrollTop = (row: Row, list: List): number => {
  if (row.top < list.scrollTop) {
    return row.top;
  }
  if (row.top + row.height > list.scrollTop + list.clientHeight) {
    return row.top + row.height - list.clientHeight;
  }
  return list.scrollTop;
};
