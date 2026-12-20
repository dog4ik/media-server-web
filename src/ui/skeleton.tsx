import { Root as SkeletonPrimitive } from "@kobalte/core/skeleton";
import type { ComponentProps, ValidComponent } from "@solidjs/web";
import { cx } from "cva";
import { merge, omit } from "solid-js";

export type SkeletonProps<T extends ValidComponent = "div"> = ComponentProps<
  typeof SkeletonPrimitive<T>
>;

export const Skeleton = <T extends ValidComponent = "div">(
  props: SkeletonProps<T>,
) => {
  const mergedProps = merge(
    {
      radius: 8,
    } as SkeletonProps,
    props,
  );
  const rest = omit(mergedProps, "class");

  let style = () => {
    return {
      height: typeof props.style === "object" ? props.style.height : undefined,
      width: typeof props.style === "object" ? props.style.width : undefined,
    };
  };

  return (
    <SkeletonPrimitive
      data-slot="skeleton"
      class={cx(
        "relative translate-z-0",
        "data-visible:after:bg-accent data-visible:after:absolute data-visible:after:inset-0 data-visible:after:z-11 data-visible:after:content-['']",
        "motion-safe:data-animate:data-visible:animate-pulse data-visible:overflow-hidden",
        props.class,
      )}
      {...rest}
      // unset default values
      style={style()}
    />
  );
};
