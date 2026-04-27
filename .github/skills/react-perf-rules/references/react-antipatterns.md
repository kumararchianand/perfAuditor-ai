# React Performance Anti-patterns Catalog

Reference catalog of the 5 performance anti-patterns detected by perfAuditor-ai. Each entry includes: why it's a problem, how to detect it via AST, severity guidelines, and good vs bad code examples.

---

## 1. Large Component

**Rule ID**: `large-component`

### Why It's a Problem
Large components are harder to maintain, test, and optimize. They tend to re-render more often because they manage too much state and logic. Splitting them improves readability and allows React to optimize re-renders at a more granular level.

### Detection Strategy
- Count lines between component function start and end
- Count hook calls (`/^use[A-Z]/`) inside the component
- Thresholds: >150 lines = medium, >300 lines = high, >5 hooks = medium

### Bad Example
```tsx
function Dashboard() {
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState('date');
  const [page, setPage] = useState(1);
  // ... 200+ more lines of mixed logic and JSX
  return <div>{/* massive JSX tree */}</div>;
}
```

### Good Example
```tsx
function Dashboard() {
  return (
    <div>
      <UserList />
      <PostFeed />
      <CommentSection />
    </div>
  );
}
```

---

## 2. Missing Memoization

**Rule ID**: `missing-memo`

### Why It's a Problem
Without `React.memo`, components re-render whenever their parent re-renders — even if their props haven't changed. Without `useMemo`, expensive computations run on every render. Without `useCallback`, new function references are created on every render, causing child components to re-render.

### Detection Strategy
- **React.memo**: Check if components receiving props (especially object/array/function types) are wrapped in `memo()`
- **useMemo**: Look for expensive operations (`.filter()`, `.map()`, `.reduce()`, `.sort()`) on arrays not wrapped in `useMemo`
- **useCallback**: Look for function definitions inside component body that are passed as props to children

### Bad Example
```tsx
function ParentComponent({ items }) {
  // Re-created every render
  const handleClick = (id) => { /* ... */ };
  
  // Re-computed every render
  const filtered = items.filter(item => item.active).sort((a, b) => a.name.localeCompare(b.name));
  
  return <ChildComponent items={filtered} onClick={handleClick} />;
}
```

### Good Example
```tsx
function ParentComponent({ items }) {
  const handleClick = useCallback((id) => { /* ... */ }, []);
  
  const filtered = useMemo(
    () => items.filter(item => item.active).sort((a, b) => a.name.localeCompare(b.name)),
    [items]
  );
  
  return <ChildComponent items={filtered} onClick={handleClick} />;
}

const ChildComponent = memo(function ChildComponent({ items, onClick }) {
  return <div>{/* ... */}</div>;
});
```

---

## 3. Inline Functions in JSX

**Rule ID**: `inline-functions`

### Why It's a Problem
Inline arrow functions in JSX props create new function references on every render. This breaks `React.memo` and `shouldComponentUpdate` optimizations on child components. The impact is especially bad inside `.map()` loops where many child components receive new references.

### Detection Strategy
- Look for `JsxAttribute` nodes where the initializer is a `JsxExpression` containing an `ArrowFunction` or `FunctionExpression`
- Also detect inline object literals in JSX props (`style={{ }}`)
- Higher severity when found inside a `.map()` callback

### Bad Example
```tsx
function UserList({ users }) {
  return (
    <ul>
      {users.map(user => (
        <UserItem
          key={user.id}
          user={user}
          onClick={() => selectUser(user.id)}
          style={{ marginBottom: 8 }}
        />
      ))}
    </ul>
  );
}
```

### Good Example
```tsx
const itemStyle = { marginBottom: 8 };

function UserList({ users }) {
  const handleClick = useCallback((id: string) => selectUser(id), []);
  
  return (
    <ul>
      {users.map(user => (
        <UserItem
          key={user.id}
          user={user}
          onSelect={handleClick}
          style={itemStyle}
        />
      ))}
    </ul>
  );
}
```

---

## 4. Missing Keys in Lists

**Rule ID**: `missing-keys`

### Why It's a Problem
Without `key` props, React cannot efficiently track which items changed, were added, or removed. This forces React to re-render the entire list instead of just the changed items. It can also cause bugs with component state being applied to the wrong items.

### Detection Strategy
- Find `.map()` calls whose callback returns JSX
- Check if the returned JSX element has a `key` prop
- The callback is typically an arrow function: `items.map(item => <Component ... />)`

### Bad Example
```tsx
function TodoList({ todos }) {
  return (
    <ul>
      {todos.map(todo => (
        <li>{todo.text}</li>
      ))}
    </ul>
  );
}
```

### Good Example
```tsx
function TodoList({ todos }) {
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>{todo.text}</li>
      ))}
    </ul>
  );
}
```

---

## 5. Bundle Impact

**Rule ID**: `bundle-impact`

### Why It's a Problem
Importing entire libraries when only a few functions are needed dramatically increases bundle size. Tree-shaking can't help with CommonJS modules or namespace imports. This increases initial load time, especially on mobile.

### Detection Strategy
- Check import statements for known large libraries
- Detect namespace imports (`import * as _ from 'lodash'`)
- Detect default imports of non-tree-shakeable libraries
- Compare against a known-size database of popular packages

### Known Large Libraries

| Library | Full Size (KB, min) | Alternative |
|---------|-------------------|-------------|
| `lodash` | ~70 | `lodash-es` (tree-shakeable) or individual imports `lodash/get` |
| `moment` | ~67 | `date-fns` (~3KB per function) or `dayjs` (~2KB) |
| `axios` | ~14 | Native `fetch` API |
| `styled-components` | ~16 | Tailwind CSS or CSS modules |

### Bad Example
```tsx
import _ from 'lodash';
import moment from 'moment';

const sorted = _.sortBy(items, 'date');
const formatted = moment(date).format('YYYY-MM-DD');
```

### Good Example
```tsx
import sortBy from 'lodash-es/sortBy';
import { format } from 'date-fns';

const sorted = sortBy(items, 'date');
const formatted = format(date, 'yyyy-MM-dd');
```

---

## Severity Guidelines

| Severity | Criteria | Examples |
|----------|----------|---------|
| **High** | Causes visible jank, bugs, or significantly increases bundle size | Missing keys in lists, full lodash import, 300+ line component |
| **Medium** | Measurable performance cost, but not immediately visible | Missing memo on frequently re-rendering component, inline functions in loops |
| **Low** | Code quality issue with minor performance impact | Inline event handler outside loops, single inline style object |
