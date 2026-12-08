import { isOutOfMemoryError, safeRead } from "../../shared/utils";
import { isGeneratedCarrierName } from "./nodeTraverser";

export interface ComponentDependency {
    component: ComponentNode;
    recordPrefix: string;
}

export class PageComponentDependencies {
    readonly pending = new Map<string, ComponentDependency>();
    private readonly canvasRootIds: Set<string>;

    constructor(private readonly pageId: string, roots: readonly SceneNode[]) {
        this.canvasRootIds = new Set(roots.map(root => safeRead(() => root.id, "")).filter(Boolean));
    }

    reference(instance: InstanceNode, copy?: ComponentDependency): string | undefined {
        try {
            const master = instance.mainComponent;
            if (!master || master.removed || master.type !== "COMPONENT" || !master.id) return undefined;

            for (let node: BaseNode | null = master; node && node.type !== "DOCUMENT"; node = readParent(node)) {
                const candidate = node;
                if (copy && node.id === copy.component.id) return copy.recordPrefix + master.id;
                if (isGeneratedCarrierName(safeRead(() => candidate.name, ""))) break;
                if (this.canvasRootIds.has(node.id)) return master.id;
            }

            let dependency = this.pending.get(master.id);
            if (!dependency) {
                const recordPrefix = `~dependency~/${encodeURIComponent(this.pageId)}/${encodeURIComponent(master.id)}/`;
                dependency = { component: master, recordPrefix };
                this.pending.set(master.id, dependency);
            }
            return dependency.recordPrefix + master.id;
        } catch (error) {
            // A host can expose an instance without granting access to its
            // library component. The complete instance subtree is still useful.
            if (isOutOfMemoryError(error)) throw error;
            return undefined;
        }
    }
}

function readParent(node: PageNode | SceneNode): BaseNode | null {
    try {
        return node.parent;
    } catch (error) {
        // Library nodes may have no readable parent on this document.
        if (isOutOfMemoryError(error)) throw error;
        return null;
    }
}
