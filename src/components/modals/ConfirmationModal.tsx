import { render } from "@solidjs/web";
import { createSignal } from "solid-js";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/ui/alert-dialog";
import { Button } from "@/ui/button";

/**
 * Returns promise with bool that indicates if user wants to continue
 */
export default function promptConfirm(
  prompt = "Are you sure?",
): Promise<boolean> {
  let { promise, resolve } = Promise.withResolvers<boolean>();
  let [showModal, setShowModal] = createSignal(true);

  function handleReset() {
    resolve(false);
    setShowModal(false);
  }

  function handleConfirm() {
    setShowModal(false);
    resolve(true);
  }

  function onClose() {
    setShowModal(false);
    resolve(false);
  }

  render(
    () => (
      <AlertDialog
        preventScroll={false}
        open={showModal()}
        onOpenChange={(opened) => !opened && onClose()}
      >
        <AlertDialogContent>
          <AlertDialogHeader class="text-2xl">Confirm action</AlertDialogHeader>
          <AlertDialogDescription class="max-h-[50dvh] overflow-y-auto wrap-anywhere">
            {prompt}
          </AlertDialogDescription>
          <form
            onReset={(e) => {
              e.preventDefault();
              handleReset();
            }}
            onSubmit={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
          >
            <AlertDialogFooter>
              <Button type="reset">Cancel</Button>
              <Button type="submit" variant={"destructive"}>
                Yes
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    ),
    document.body,
  );

  return promise;
}
