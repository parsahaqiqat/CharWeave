import type { AriaAttributes } from "react";

type IconProps = {
  size?: number;
  className?: string;
  "aria-label"?: string;
} & Pick<AriaAttributes, "aria-hidden">;

function icon(name: string) {
  return function BrandIcon({
    size = 16,
    className,
    "aria-label": label,
    "aria-hidden": hidden,
  }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        className={className}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={hidden ?? (label ? undefined : true)}
        focusable="false"
      >
        <use href={`/brand/icons.svg#cw-${name}`} />
      </svg>
    );
  };
}
export const AccessIcon = icon("access");
export const ArrowDown = icon("priority-low");
export const ArrowUp = icon("priority-high");
export const AuthenticatorIcon = icon("authenticator");
export const Bug = icon("type-bug");
export const Building2 = icon("workspace");
export const CalendarDays = icon("calendar");
export const CheckCircle2 = icon("status-done");
export const ChevronDown = icon("chevron-down");
export const ChevronRight = icon("chevron-right");
export const Circle = icon("status-todo");
export const CircleAlert = icon("alert");
export const CircleDot = icon("status-progress");
export const CircleEllipsis = icon("empty");
export const Equal = icon("priority-normal");
export const Eye = icon("eye");
export const EyeOff = icon("eye-off");
export const Flag = icon("priority");
export const Folder = icon("project");
export const GripVertical = icon("grip");
export const Kanban = icon("board");
export const KeyRound = icon("key");
export const LayoutGrid = icon("workspace");
export const List = icon("list");
export const ListFilter = icon("filter");
export const ListTodo = icon("issues");
export const LockKeyhole = icon("lock");
export const LogOut = icon("sign-out");
export const Menu = icon("menu");
export const MoveIcon = icon("move");
export const Pencil = icon("edit");
export const Plug = icon("connection");
export const Plus = icon("plus");
export const PriorityUrgent = icon("priority-urgent");
export const Search = icon("search");
export const SearchX = icon("search-none");
export const Shield = icon("admin");
export const SignIn = icon("sign-in");
export const SquareCheck = icon("type-task");
export const Story = icon("type-story");
export const TeamIcon = icon("team");
export const Terminal = icon("terminal");
export const UserRoundMinus = icon("person-remove");
export const Users = icon("members");
export const X = icon("close");

export const CopyIcon = icon("copy");
export const DownloadIcon = icon("download");
export const WarningIcon = icon("warning");
export const ClockIcon = icon("clock");
export const CheckIcon = icon("check");
export const ArchiveIcon = icon("archive");
