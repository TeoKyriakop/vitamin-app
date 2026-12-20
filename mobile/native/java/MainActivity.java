package io.github.teokyriakop.vitamincompass;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VcWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
