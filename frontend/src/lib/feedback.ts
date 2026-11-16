import { emitCity } from "./scenery"
import { sfx } from "./sound"

export const feedback = {
  error: () => {
    sfx.error()
    emitCity("error")
  },
  success: () => {
    sfx.success()
    emitCity("success")
  },
}
